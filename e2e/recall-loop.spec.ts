import { expect, test } from "@playwright/test";

test.describe("RecallLoop full diagnostic active-recall loop", () => {
  test("sample ingestion -> misconception -> streaming hints -> reveal -> reload persistence -> targeted retest", async ({
    page,
    request,
  }) => {
    // 1. Land on home page and wait for hydration
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", {
        name: /Stop Re-Reading\. Prove What You Know\./i,
      }),
    ).toBeVisible();
    await expect(page.getByText(/Diagnostic Active-Recall Engine/i)).toHaveCount(0);
    await expect(page.getByText(/Zero sign-up/i)).toHaveCount(0);

    // 1b. Verify interactive ID / EN header switcher persists across reload
    await page.getByTestId("locale-id").click();
    await expect(
      page.getByRole("heading", {
        name: /Berhenti Membaca Ulang\. Buktikan Pemahamanmu\./i,
      }),
    ).toBeVisible();
    await page.reload({ waitUntil: "networkidle" });
    await expect(
      page.getByRole("heading", {
        name: /Berhenti Membaca Ulang\. Buktikan Pemahamanmu\./i,
      }),
    ).toBeVisible();
    await page.getByTestId("locale-en").click();
    await expect(
      page.getByRole("heading", {
        name: /Stop Re-Reading\. Prove What You Know\./i,
      }),
    ).toBeVisible();

    // 1c. Verify slide-able drag behavior on Sample Notebook Rail
    const rail = page.getByTestId("sample-rail-viewport");
    await rail.scrollIntoViewIfNeeded();
    await expect(rail).toHaveAttribute(
      "data-active-key",
      "utbk-biologi-fotosintesis",
    );
    const box = await rail.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      const cy = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * 0.6, cy);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.3, cy, { steps: 8 });
      await page.mouse.up();
      await expect(rail).toHaveAttribute(
        "data-active-key",
        "cs-algorithms-structures",
      );

      // Slide back to center sample (UTBK Biologi)
      await page.mouse.move(box.x + box.width * 0.35, cy);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.65, cy, { steps: 8 });
      await page.mouse.up();
      await expect(rail).toHaveAttribute(
        "data-active-key",
        "utbk-biologi-fotosintesis",
      );
    }

    await page.getByTestId("sample-card-utbk-biologi-fotosintesis").click();
    await page.waitForURL(/\/study\/[0-9a-f-]{36}$/, { timeout: 30_000 });

    const studyUrl = page.url();
    const studySetId = studyUrl.split("/study/")[1] ?? "";
    expect(studySetId).toMatch(/^[0-9a-f-]{36}$/);

    await expect(page.getByTestId("round-badge")).toContainText(
      "Diagnostic Round 1",
    );

    // 2. Verify Answer Secrecy over the wire for unresolved questions
    const cookies = await page.context().cookies();
    const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join("; ");
    const apiRes = await request.get(`/api/study-sets/${studySetId}`, {
      headers: { Cookie: cookieHeader },
    });
    expect(apiRes.status()).toBe(200);
    const apiPayload = (await apiRes.json()) as {
      rounds: Array<{
        questions: Array<Record<string, unknown>>;
      }>;
    };
    const firstApiQ = apiPayload.rounds[0]?.questions[0];
    expect(firstApiQ?.resolved).toBe(false);
    expect("correctIndex" in (firstApiQ ?? {})).toBe(false);
    expect("explanation" in (firstApiQ ?? {})).toBe(false);
    expect("sourceQuote" in (firstApiQ ?? {})).toBe(false);

    // 3. Q1: Submit WRONG answer (index 1; mock Q1 correct is 0) with Sure confidence
    await page.getByTestId("option-1").click();
    await page.getByTestId("confidence-sure").click();
    await page.getByTestId("btn-submit-answer").click();

    await expect(page.getByTestId("socratic-tutor-panel")).toBeVisible();
    await expect(page.getByTestId("socratic-tutor-panel")).toContainText(
      /High-confidence misconception/i,
    );

    // Stream Stage 1 hint
    await page.getByTestId("btn-hint-stage-1").click();
    await expect(page.getByTestId("hint-stage-1")).toContainText(
      "Socratic Hint",
    );
    await expect(page.getByTestId("btn-hint-stage-2")).toBeVisible({
      timeout: 20_000,
    });

    // Stream Stage 2 hint
    await page.getByTestId("btn-hint-stage-2").click();
    await expect(page.getByTestId("hint-stage-2")).toContainText("Deeper Clue");
    await expect(page.getByTestId("hint-stage-2")).toContainText(
      "Petunjuk lebih spesifik",
      { timeout: 20_000 },
    );

    // Reveal answer + grounded citation
    await page.getByTestId("btn-reveal-answer").click();
    await expect(page.getByTestId("resolved-feedback")).toContainText(
      /Answer revealed: Option A/i,
    );
    await expect(page.getByTestId("resolved-feedback")).toContainText(
      "Verified in notes",
    );

    await page.getByTestId("btn-next-question").click();

    // 4. Complete remaining 4 questions correctly (mock indices: 1, 2, 3, 0)
    const remainingCorrectIndices = [1, 2, 3, 0];
    for (const correctIdx of remainingCorrectIndices) {
      await page.getByTestId(`option-${correctIdx}`).click();
      await page.getByTestId("confidence-sure").click();
      await page.getByTestId("btn-submit-answer").click();
      await expect(page.getByTestId("resolved-feedback")).toContainText(
        "Correct!",
      );
      await expect(page.getByTestId("resolved-feedback")).toContainText(
        "Verified in notes",
      );
      await page.getByTestId("btn-next-question").click();
    }

    // 5. Verify dashboard & persistence across full page reload
    await page.waitForURL(new RegExp(`/study/${studySetId}/dashboard$`));
    await expect(page.getByTestId("concept-card-misconception")).toHaveCount(1);

    const scoreBeforeText =
      (await page.getByTestId("overall-mastery-score").textContent()) ?? "0%";
    const scoreBefore = Number.parseInt(scoreBeforeText.replace("%", ""), 10);

    await page.reload();
    await expect(page.getByTestId("concept-card-misconception")).toHaveCount(1);
    await expect(page.getByTestId("overall-mastery-score")).toHaveText(
      `${scoreBefore}%`,
    );

    // 6. Trigger 1-click Retest Weak Concepts
    await page.getByTestId("btn-retest-weak").click();
    await page.waitForURL(new RegExp(`/study/${studySetId}\\?round=`));
    await expect(page.getByTestId("round-badge")).toContainText(
      "Weak-Spot Retest #2",
    );

    // 7. Answer all 3 retest questions correctly (mock indices: 0, 1, 2)
    for (const correctIdx of [0, 1, 2]) {
      await page.getByTestId(`option-${correctIdx}`).click();
      await page.getByTestId("confidence-sure").click();
      await page.getByTestId("btn-submit-answer").click();
      await expect(page.getByTestId("resolved-feedback")).toContainText(
        "Correct!",
      );
      await page.getByTestId("btn-next-question").click();
    }

    // 8. Verify mastery score increased on dashboard after targeted retest
    await page.waitForURL(new RegExp(`/study/${studySetId}/dashboard$`));
    const scoreAfterText =
      (await page.getByTestId("overall-mastery-score").textContent()) ?? "0%";
    const scoreAfter = Number.parseInt(scoreAfterText.replace("%", ""), 10);
    expect(scoreAfter).toBeGreaterThan(scoreBefore);

    // 9. Mobile viewport layout sanity (no horizontal overflow)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const dashOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    );
    expect(dashOverflow).toBe(true);

    await page.goto("/");
    const homeOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth + 1,
    );
    expect(homeOverflow).toBe(true);
  });
});

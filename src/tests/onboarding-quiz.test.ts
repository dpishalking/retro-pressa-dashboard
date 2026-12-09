import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/**
 * Quiz onboarding: path building, grading (no answer keys to the client), sequential unlock,
 * final test + ROP review, session gate, API role gates, safe progress writes.
 * Runs against a temp data dir; no network (Telegram/trainer env cleared).
 */
async function main() {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "rp-onb-test-"));
  const trainingDir = path.join(tmp, "training");
  mkdirSync(trainingDir, { recursive: true });
  copyFileSync(path.join(process.cwd(), "data", "training", "products.json"), path.join(trainingDir, "products.json"));
  const usersFile = path.join(tmp, "auth", "users.json");
  mkdirSync(path.dirname(usersFile), { recursive: true });
  process.env.TRAINING_DATA_DIR = trainingDir;
  process.env.AUTH_USERS_FILE = usersFile;
  process.env.AUTH_CATALOG_DIR = path.join(tmp, "auth-catalog");
  process.env.AUTH_SECRET = "test-secret-onboarding-quiz-123456";
  for (const key of ["LANDING_LEAD_ALERT_BOT_TOKEN", "TRAINER_BOT_TOKEN", "TRAINER_ADMIN_API_KEY", "ADMIN_API_KEY"]) delete process.env[key];

  const now = new Date().toISOString();
  const baseUser = { passwordHash: "x:y", bitrixUserId: null, mopPayTrack: "regular", internshipStartedOn: null, approvedAt: null, registrationPending: false, registrationRejected: false, active: true, createdAt: now, updatedAt: now };
  writeFileSync(
    usersFile,
    JSON.stringify({
      version: 1,
      updatedAt: now,
      users: [
        { ...baseUser, id: "admin-default", login: "admin", name: "Админ", accessLevel: "admin", mopPayTrack: null },
        { ...baseUser, id: "user-rop", login: "rop", name: "Ольга РОП", accessLevel: "rop", mopPayTrack: null },
        { ...baseUser, id: "user-old", login: "old", name: "Старый менеджер", accessLevel: "mop" },
        { ...baseUser, id: "user-new", login: "new", name: "Новый менеджер", accessLevel: "mop", onboardingRequired: true, onboardingPassedAt: null }
      ]
    })
  );

  const { buildOnboardingPath, assignQuestionsToSteps } = await import("@/lib/onboarding-quiz/path");
  const { DEFAULT_ONBOARDING_PATH_CONFIG } = await import("@/lib/onboarding-quiz/path-config");
  const grading = await import("@/lib/onboarding-quiz/grading");
  const progress = await import("@/lib/onboarding-quiz/progress");
  const gate = await import("@/lib/auth/onboarding-gate");
  const access = await import("@/lib/auth/access");
  const session = await import("@/lib/auth/session");
  const redact = await import("@/lib/training/redact");
  const fsSafe = await import("@/lib/fs-safe");
  const store = await import("@/lib/onboarding-quiz/store");
  const service = await import("@/lib/onboarding-quiz/service");
  const authStore = await import("@/lib/auth/store");
  const { listProducts } = await import("@/lib/training/store");
  const { listTrackModules } = await import("@/lib/training/track-modules");

  // ——— Path from the real catalogs ———
  const products = await listProducts();
  const crm = await listTrackModules("crm");
  const onbPath = buildOnboardingPath(products, crm);
  const productLevels = onbPath.levels.filter((level) => level.kind === "product");
  const crmLevels = onbPath.levels.filter((level) => level.kind === "crm");
  // Only the configured core products are in the quiz, in the configured order.
  assert.deepEqual(
    productLevels.map((level) => level.sourceId),
    ["personal-newspaper", "retro-newspaper", "personal-magazine", "life-story", "glossy-magazine"],
    "quiz has the 5 core products in order"
  );
  assert.deepEqual(DEFAULT_ONBOARDING_PATH_CONFIG.productIds, productLevels.map((level) => level.sourceId), "path.json drives the order");
  const removed = products.filter((product) => product.id !== "final-exam" && !productLevels.some((level) => level.sourceId === product.id));
  assert.ok(removed.length > 0, "catalog has other products that are not in the quiz");
  for (const product of removed) {
    assert.ok(![...onbPath.questions.values()].some((question) => question.levelId === `p.${product.id}`), `${product.id}: removed product not in final pool`);
  }
  const custom = buildOnboardingPath(products, crm, { productIds: ["glossy-magazine", "life-story", "no-such-product"], includeCrm: false });
  assert.deepEqual(custom.levels.map((level) => level.id), ["p.glossy-magazine", "p.life-story"], "config controls products, order and CRM");
  // CRM is out of the quiz (new CRM is coming): products only.
  assert.equal(DEFAULT_ONBOARDING_PATH_CONFIG.includeCrm, false, "path.json switches CRM off");
  assert.ok(crm.length > 0, "CRM catalog still exists for /training");
  assert.equal(crmLevels.length, 0, "no CRM levels in the quiz");
  assert.equal(onbPath.levels.length, 5, "5 product levels");
  assert.ok(onbPath.levels.every((level) => level.kind === "product" && level.chapter === "products"), "all levels are products");
  const crmQuestionIds = new Set(crm.flatMap((module) => (module.questions ?? []).map((question) => question.id)));
  assert.ok(![...onbPath.questions.keys()].some((id) => crmQuestionIds.has(id)), "no CRM questions in the final pool");
  const withCrm = buildOnboardingPath(products, crm, { ...DEFAULT_ONBOARDING_PATH_CONFIG, includeCrm: true });
  assert.equal(withCrm.levels.filter((level) => level.kind === "crm").length, crm.length, "includeCrm: true brings CRM levels back");
  const seen = new Set<string>();
  for (const level of onbPath.levels) {
    if (level.kind === "product") {
      assert.ok(level.steps.length >= 4 && level.steps.length <= 6, `${level.id}: 4–6 steps, got ${level.steps.length}`);
    } else {
      assert.ok(level.steps.length >= 1 && level.steps.length <= 6, `${level.id}: 1–6 steps`);
    }
    for (const step of level.steps) {
      assert.ok(step.questionIds.length <= 3, `${level.id}/${step.id}: at most 3 questions`);
      for (const id of step.questionIds) {
        assert.ok(onbPath.questions.has(id), `question ${id} exists`);
        assert.ok(!seen.has(id), `question ${id} used once`);
        assert.equal(onbPath.questions.get(id)?.levelId, level.id, "question belongs to its level");
        seen.add(id);
      }
    }
    const questionsInLevel = [...onbPath.questions.values()].filter((question) => question.levelId === level.id).length;
    const assigned = level.steps.reduce((sum, step) => sum + step.questionIds.length, 0);
    assert.equal(assigned, Math.min(questionsInLevel, level.steps.length * 3), `${level.id}: questions spread over steps`);
  }
  // Explicit step mapping: every core-product question names its step and lands there (3 per step).
  for (const level of productLevels) {
    const product = products.find((item) => `p.${item.id}` === level.id)!;
    assert.equal(product.questions.length, 15, `${product.id}: 15 questions`);
    for (const step of level.steps) {
      const placed = step.questionIds.map((id) => onbPath.questions.get(id)!);
      assert.equal(placed.length, 3, `${level.id}/${step.id}: 3 questions`);
      assert.ok(placed.every((question) => question.step === step.id), `${level.id}/${step.id}: questions follow their explicit step`);
    }
  }
  {
    // Questions without a step keep the word-overlap fallback; a split step spreads its questions over the parts.
    const mk = (id: string, step?: string, order = 1) => ({ id, levelId: "l", originalId: id, text: id, type: "single" as const, sortOrder: order, step, answers: [{ id: `${id}-a`, text: "a", isCorrect: true }] });
    const mkStep = (id: string) => ({ id, title: id, emoji: "x", blocks: [{ text: "какой-то текст про газету" }], media: [], questionIds: [] as string[] });
    const placed = assignQuestionsToSteps(
      [mkStep("what"), mkStep("what-2"), mkStep("who")],
      [mk("q1", "what", 1), mk("q2", "what", 2), mk("q3", "who", 3), mk("q4", "who", 4), mk("q5", undefined, 5)]
    );
    assert.ok(placed[0].questionIds.includes("q1") && !placed[0].questionIds.includes("q2"), "first part of a split step");
    assert.ok(placed[1].questionIds.includes("q2") && !placed[1].questionIds.includes("q1"), "second part of a split step");
    assert.ok(placed[2].questionIds.includes("q3") && placed[2].questionIds.includes("q4"), "who step keeps its own questions");
    assert.equal(new Set(placed.flatMap((step) => step.questionIds)).size, 5, "every question placed once");
  }

  // Question quality rules for the core products: short stems, similar option lengths, correct answer is not the giveaway.
  {
    let longest = 0;
    let total = 0;
    for (const level of productLevels) {
      for (const question of [...onbPath.questions.values()].filter((item) => item.levelId === level.id)) {
        total += 1;
        assert.equal(question.type, "single", `${question.id}: single choice`);
        assert.equal(question.answers.length, 3, `${question.id}: 3 options`);
        assert.equal(question.answers.filter((answer) => answer.isCorrect).length, 1, `${question.id}: one correct option`);
        assert.ok(question.text.split(/\s+/).length <= 15, `${question.id}: stem up to 15 words`);
        const lengths = question.answers.map((answer) => answer.text.length);
        const max = Math.max(...lengths);
        const min = Math.min(...lengths);
        assert.ok(max / min <= 1.25 || max - min <= 6, `${question.id}: options of similar length (${lengths.join("/")})`);
        const correct = question.answers.find((answer) => answer.isCorrect)!;
        if (correct.text.length === max && lengths.filter((length) => length === max).length === 1) longest += 1;
      }
    }
    assert.ok(longest / total <= 0.35, `correct answer is the longest in ${longest}/${total} questions (limit 35%)`);
  }
  // Internal jargon is not used in the core quizzes (one definition question is allowed).
  const questionsWith = (re: RegExp) =>
    [...onbPath.questions.values()].filter((question) => re.test([question.text, ...question.answers.map((answer) => answer.text)].join(" "))).length;
  assert.ok(questionsWith(/Party Page/) <= 1, "Party Page is asked about once (definition), not sprinkled everywhere");
  assert.ok(questionsWith(/Репродукци/) <= 2, "«Репродукция» is asked about only as a definition and as the chat name");
  assert.ok(questionsWith(/(^|\s)чат/i) <= 1, "the internal chat is mentioned in one question at most");

  // Text comes from the catalog verbatim (no invented facts).
  const firstProduct = products.find((product) => `p.${product.id}` === productLevels[0].id)!;
  const allText = productLevels[0].steps.flatMap((step) => step.blocks.map((block) => block.text)).join("\n\n");
  for (const paragraph of firstProduct.description.split(/\n\s*\n/).filter(Boolean)) assert.ok(allText.includes(paragraph.trim()));

  // ——— Grading never leaks keys ———
  const anyQuestion = [...onbPath.questions.values()][0];
  const publicQuestion = grading.toPublicQuestion(anyQuestion, "seed");
  assert.ok(!JSON.stringify(publicQuestion).includes("isCorrect"), "public question has no isCorrect");
  assert.equal(publicQuestion.answers.length, anyQuestion.answers.length);
  const key = grading.correctAnswerIds(anyQuestion);
  assert.equal(grading.gradeAnswer(anyQuestion, { questionId: anyQuestion.id, selectedAnswerIds: key }).isCorrect, true);
  const wrong = anyQuestion.answers.find((answer) => !answer.isCorrect)!;
  assert.equal(grading.gradeAnswer(anyQuestion, { questionId: anyQuestion.id, selectedAnswerIds: [wrong.id] }).isCorrect, false);
  assert.equal(grading.gradeAnswer(anyQuestion, { questionId: anyQuestion.id, selectedAnswerIds: ["forged-id"] }).isCorrect, false);
  assert.equal(grading.gradeAnswer(anyQuestion, { questionId: anyQuestion.id, selectedAnswerIds: [...key, wrong.id] }).isCorrect, false, "single: two picks is wrong");
  const multi = { ...anyQuestion, type: "multiple" as const, answers: [
    { id: "a", text: "A", isCorrect: true }, { id: "b", text: "B", isCorrect: true }, { id: "c", text: "C", isCorrect: false }
  ] };
  assert.equal(grading.gradeAnswer(multi, { questionId: multi.id, selectedAnswerIds: ["b", "a"] }).isCorrect, true);
  assert.equal(grading.gradeAnswer(multi, { questionId: multi.id, selectedAnswerIds: ["a"] }).isCorrect, false);
  assert.equal(grading.stepPassed(2, 3), true);
  assert.equal(grading.stepPassed(1, 3), false);
  assert.equal(grading.stepPassed(1, 2), false);
  assert.equal(grading.stepPassed(2, 2), true);
  assert.equal(grading.stepPassed(0, 0), true);

  // ——— Sequential unlock (pure) ———
  const state = progress.createEmptyState("u", "U");
  const [l1, l2] = onbPath.levels;
  assert.equal(progress.canOpenLevel(onbPath, state, l1.id), true);
  assert.equal(progress.canOpenLevel(onbPath, state, l2.id), false, "level 2 locked at start");
  assert.equal(progress.canSubmitStep(onbPath, state, l1.id, l1.steps[1].id), false, "step 2 locked before step 1");
  for (const step of l1.steps) state.steps[progress.stepKey(l1.id, step.id)] = { passedAt: now, attempts: 1, lastScore: 100 };
  assert.equal(progress.canOpenLevel(onbPath, state, l2.id), true, "level 2 opens after level 1");
  assert.equal(progress.finalStatus(onbPath, state), "locked");
  const view = progress.buildProgressView(onbPath, state);
  assert.equal(view.levels[0].status, "done");
  assert.equal(view.levels[1].status, "current");
  assert.equal(view.levels[2].status, "locked");
  assert.ok(view.percent > 0 && view.percent < 100);

  // ——— Old progress on products removed from the quiz is ignored, not an error ———
  const legacy = progress.createEmptyState("legacy", "Legacy");
  const legacyFirstStep = l1.steps[0];
  legacy.steps[progress.stepKey(l1.id, legacyFirstStep.id)] = { passedAt: now, attempts: 1, lastScore: 100 };
  for (const product of removed) {
    legacy.steps[progress.stepKey(`p.${product.id}`, "what")] = { passedAt: now, attempts: 1, lastScore: 100 };
    legacy.steps[progress.stepKey(`p.${product.id}`, "who")] = { passedAt: now, attempts: 1, lastScore: 100 };
  }
  const legacyView = progress.buildProgressView(onbPath, legacy);
  assert.equal(legacyView.doneSteps, 1, "only steps of levels in the path count");
  assert.equal(legacyView.totalSteps, onbPath.levels.reduce((sum, level) => sum + level.steps.length, 0));
  assert.equal(legacyView.percent, Math.round((1 / legacyView.totalSteps) * 100), "percent recalculated over the new path");
  assert.equal(legacyView.currentLevelId, l1.id);
  assert.equal(progress.canOpenLevel(onbPath, legacy, l2.id), false);
  assert.equal(legacyView.xp, 10);
  // Progress on CRM modules (removed from the quiz) is ignored too.
  for (const module of crm) {
    legacy.steps[progress.stepKey(`c.${module.id}`, "s1")] = { passedAt: now, attempts: 1, lastScore: 100 };
  }
  const legacyCrmView = progress.buildProgressView(onbPath, legacy);
  assert.equal(legacyCrmView.doneSteps, 1, "CRM steps in old progress do not count");
  assert.equal(legacyCrmView.totalSteps, legacyView.totalSteps, "total steps = product steps only");
  assert.equal(legacyCrmView.xp, 10);

  // ——— Final test question pick ———
  const picked = progress.pickFinalQuestionIds(onbPath);
  assert.ok(picked.length >= 20 && picked.length <= 25, `final has 20–25 questions, got ${picked.length}`);
  assert.equal(new Set(picked).size, picked.length, "no duplicates in final");
  const levelsCovered = new Set(picked.map((id) => onbPath.questions.get(id)!.levelId));
  assert.equal(levelsCovered.size, Math.min(onbPath.levels.length, picked.length), "every level is asked in the final");

  // ——— Session gate ———
  assert.equal(gate.userNeedsOnboarding({ accessLevel: "mop" }), false, "old manager is never gated");
  assert.equal(gate.userNeedsOnboarding({ accessLevel: "mop", onboardingRequired: true, onboardingPassedAt: null }), true);
  assert.equal(gate.userNeedsOnboarding({ accessLevel: "mop", onboardingRequired: true, onboardingPassedAt: now }), false);
  assert.equal(gate.userNeedsOnboarding({ accessLevel: "rop", onboardingRequired: true }), false);
  const gatedToken = session.createSessionToken(gate.toSessionUserWithGate({ id: "user-new", login: "new", name: "N", accessLevel: "mop", onboardingRequired: true }));
  const gatedSession = session.parseSessionToken(gatedToken);
  assert.equal(gatedSession?.ob, 1, "gate survives the signed cookie");
  assert.equal(gate.sessionNeedsOnboarding(gatedSession), true);
  const oldSession = session.parseSessionToken(session.createSessionToken(gate.toSessionUserWithGate({ id: "user-old", login: "old", name: "O", accessLevel: "mop" })));
  assert.equal(oldSession?.ob, undefined);
  assert.equal(gate.sessionNeedsOnboarding(oldSession), false);
  const [body, signature] = gatedToken.split(".");
  const forgedBody = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url").toString()), ob: undefined })).toString("base64url");
  assert.equal(session.parseSessionToken(`${forgedBody}.${signature}`), null, "cannot drop the gate without the secret");
  assert.equal(access.homePathForSession(gatedSession!), "/start");
  assert.equal(access.homePathForSession(oldSession!), "/hub");
  assert.equal(gate.isOnboardingAllowedPage("/start"), true);
  assert.equal(gate.isOnboardingAllowedPage("/start/level/p.x"), true);
  assert.equal(gate.isOnboardingAllowedPage("/start/review"), false);
  assert.equal(gate.isOnboardingAllowedPage("/training"), false);
  assert.equal(gate.isOnboardingAllowedPage("/hub"), false);
  assert.equal(gate.isOnboardingAllowedApi("/api/onboarding/state"), true);
  assert.equal(gate.isOnboardingAllowedApi("/api/onboarding/review"), false);
  assert.equal(gate.isOnboardingAllowedApi("/api/auth/logout"), true);
  assert.equal(gate.isOnboardingAllowedApi("/api/training/products"), false, "gated manager cannot read training catalog");
  assert.equal(gate.isOnboardingAllowedApi("/api/me/cabinet"), false);

  // ——— Page and API role rules ———
  assert.equal(access.canAccessRoute("mop", "/start"), true);
  assert.equal(access.canAccessRoute("mop", "/start/review"), false);
  assert.equal(access.canAccessRoute("rop", "/start/review"), true);
  assert.equal(access.canAccessRoute("partner", "/start"), false);
  for (const api of ["/api/company-snapshot", "/api/financial-report", "/api/analytics/ask", "/api/analytics/ceo-snapshot", "/api/planning/plan", "/api/predictive/overview", "/api/conversations/history", "/api/marketing/funnels", "/api/landings/sources", "/api/payroll/managers", "/api/products", "/api/product-passports", "/api/rop/shift-feedback", "/api/training/supervisors/reports"]) {
    assert.equal(access.canAccessApi("mop", api), false, `mop blocked from ${api}`);
    assert.equal(access.canAccessApi("partner", api), false, `partner blocked from ${api}`);
    assert.equal(access.canAccessApi("admin", api), true, `admin allowed ${api}`);
  }
  for (const api of ["/api/analytics/ask", "/api/company-snapshot", "/api/financial-report", "/api/conversations/history", "/api/products", "/api/payroll/managers"]) {
    assert.equal(access.canAccessApi("rop", api), true, `rop allowed ${api}`);
  }
  assert.equal(access.canAccessApi("rop", "/api/planning/plan"), true, "planning (digital twin) is open to ROP");
  for (const api of ["/api/training/products", "/api/training/progress", "/api/training/quiz", "/api/me/cabinet", "/api/motivation", "/api/onboarding/state", "/api/products/public/abc", "/api/auth/me"]) {
    assert.equal(access.canAccessApi("mop", api), true, `mop still allowed ${api}`);
  }

  // ——— Training catalog redaction ———
  const redacted = redact.redactForSession(products[0], { accessLevel: "mop" });
  assert.ok(!JSON.stringify(redacted.questions).includes("isCorrect"), "mop gets no answer keys from /api/training/products");
  assert.ok(JSON.stringify(redact.redactForSession(products[0], { accessLevel: "admin" }).questions).includes("isCorrect"), "admin editor keeps keys");

  // ——— Safe writes ———
  let counter = 0;
  await Promise.all(
    Array.from({ length: 25 }, () =>
      fsSafe.withKeyLock("k", async () => {
        const value = counter;
        await new Promise((resolve) => setTimeout(resolve, 1));
        counter = value + 1;
      })
    )
  );
  assert.equal(counter, 25, "per-key lock serializes read-modify-write");
  await Promise.all(
    Array.from({ length: 20 }, () =>
      store.updateOnboardingState("user-race", "Race", (current) => {
        const record = current.steps.x ?? { attempts: 0, lastScore: 0 };
        record.attempts += 1;
        current.steps.x = record;
      })
    )
  );
  assert.equal((await store.getOnboardingState("user-race")).steps.x.attempts, 20, "no lost updates in onboarding progress");

  // ——— Service end to end: new manager → all levels → final → ROP ———
  const newUser = { id: "user-new", name: "Новый менеджер" };
  await assert.rejects(service.getLevelView(newUser, onbPath.levels[1].id), /откроется/, "cannot open level 2 first");
  await assert.rejects(service.submitStep(newUser, onbPath.levels[1].id, onbPath.levels[1].steps[0].id, []), /предыдущие/);
  const levelView = await service.getLevelView(newUser, onbPath.levels[0].id);
  assert.ok(!JSON.stringify(levelView).includes("isCorrect"), "level API sends no keys");
  assert.equal(levelView.level.steps[0].correct, undefined, "no answers before passing");

  const firstStep = onbPath.levels[0].steps[0];
  if (firstStep.questionIds.length) {
    const bad = await service.submitStep(newUser, onbPath.levels[0].id, firstStep.id, firstStep.questionIds.map((id) => ({ questionId: id, selectedAnswerIds: [] })));
    assert.equal(bad.passed, false);
    assert.equal(bad.correctAnswers, undefined, "failed attempt does not reveal keys");
  }
  await assert.rejects(service.startFinal(newUser), /Финал откроется/);
  for (const level of onbPath.levels) {
    for (const step of level.steps) {
      const answers = step.questionIds.map((id) => ({ questionId: id, selectedAnswerIds: grading.correctAnswerIds(onbPath.questions.get(id)!) }));
      const result = await service.submitStep(newUser, level.id, step.id, answers);
      assert.equal(result.passed, true, `${level.id}/${step.id} passes with right answers`);
    }
  }
  const afterLevels = await service.getProgress(newUser);
  assert.equal(afterLevels.view.allLevelsDone, true);
  assert.equal(afterLevels.view.percent, 100);
  assert.equal(afterLevels.view.final.status, "ready");

  const exam1 = await service.startFinal(newUser);
  assert.ok(exam1.questions.length >= 20 && exam1.questions.length <= 25);
  assert.ok(!JSON.stringify(exam1).includes("isCorrect"), "final sends no keys");
  const again = await service.startFinal(newUser);
  assert.equal(again.examId, exam1.examId, "reopening keeps the same exam");
  const failed = await service.submitFinal(newUser, exam1.examId, []);
  assert.equal(failed.passed, false);
  assert.equal(failed.progress.final.status, "failed");
  await assert.rejects(service.submitFinal(newUser, exam1.examId, []), /устарел/, "an exam is submitted once");

  const exam2 = await service.startFinal(newUser);
  assert.notEqual(exam2.examId, exam1.examId);
  const passed = await service.submitFinal(
    newUser,
    exam2.examId,
    exam2.questions.map((question) => ({ questionId: question.id, selectedAnswerIds: grading.correctAnswerIds(onbPath.questions.get(question.id)!) }))
  );
  assert.equal(passed.passed, true);
  assert.equal(passed.scorePercent, 100);
  assert.equal(passed.progress.final.status, "awaiting_review", "auto-pass waits for the ROP");
  assert.equal((await authStore.findUserById("user-new"))?.onboardingPassedAt, null, "not unlocked before ROP");
  await assert.rejects(service.startFinal(newUser), /уже сдан/);

  await assert.rejects(service.decideReview({ id: "user-old", name: "O", accessLevel: "mop" }, "user-new", "approve"), /РОПу/);
  const reviewRows = await service.listForReview();
  const row = reviewRows.find((item) => item.userId === "user-new")!;
  assert.equal(row.finalStatus, "awaiting_review");
  assert.equal(row.attempt?.answers.length, exam2.questions.length, "ROP sees every answer");
  assert.ok(!reviewRows.some((item) => item.userId === "user-old"), "old managers are not in the quiz list");

  await service.decideReview({ id: "user-rop", name: "Ольга РОП", accessLevel: "rop" }, "user-new", "return", "Повтори Первое письмо");
  const returned = await service.getProgress(newUser);
  assert.equal(returned.view.final.status, "returned");
  assert.equal(returned.view.final.reviewComment, "Повтори Первое письмо");
  assert.equal((await authStore.findUserById("user-new"))?.onboardingPassedAt, null);

  // ——— A final opened before CRM was removed (contains CRM questions) is reset, not graded ———
  const staleUser = { id: "user-stale", name: "Старый финал" };
  for (const level of onbPath.levels) {
    for (const step of level.steps) {
      const answers = step.questionIds.map((id) => ({ questionId: id, selectedAnswerIds: grading.correctAnswerIds(onbPath.questions.get(id)!) }));
      assert.equal((await service.submitStep(staleUser, level.id, step.id, answers)).passed, true);
    }
  }
  assert.equal((await service.getProgress(staleUser)).view.final.status, "ready", "5 products are enough to open the final");
  const crmIds = [...withCrm.questions.keys()].filter((id) => !onbPath.questions.has(id));
  assert.ok(crmIds.length > 0);
  const staleExamId = "exam-with-crm";
  await store.updateOnboardingState(staleUser.id, staleUser.name, (current) => {
    current.final.current = { examId: staleExamId, questionIds: [...progress.pickFinalQuestionIds(onbPath).slice(0, 18), ...crmIds.slice(0, 2)], startedAt: now };
  });
  await assert.rejects(service.submitFinal(staleUser, staleExamId, []), /Список вопросов обновился/, "submitting an old exam with CRM questions is rejected");
  const freshExam = await service.startFinal(staleUser);
  assert.notEqual(freshExam.examId, staleExamId, "opening the final again draws a new exam");
  assert.equal(freshExam.questions.length, 20);
  assert.ok(freshExam.questions.every((question) => onbPath.questions.has(question.id)), "new exam has only product questions");

  const exam3 = await service.startFinal(newUser);
  await service.submitFinal(
    newUser,
    exam3.examId,
    exam3.questions.map((question) => ({ questionId: question.id, selectedAnswerIds: grading.correctAnswerIds(onbPath.questions.get(question.id)!) }))
  );
  await service.decideReview({ id: "user-rop", name: "Ольга РОП", accessLevel: "rop" }, "user-new", "approve");
  const approvedUser = await authStore.findUserById("user-new");
  assert.ok(approvedUser?.onboardingPassedAt, "ROP approval sets the flag");
  assert.equal(gate.userNeedsOnboarding(approvedUser), false, "gate lifted after approval");
  assert.equal(gate.toSessionUserWithGate(approvedUser!).ob, undefined, "reissued cookie has no gate");
  assert.equal((await service.getProgress(newUser)).view.final.status, "approved");
  assert.equal((await authStore.findUserById("user-old"))?.onboardingRequired ?? false, false, "old manager untouched");

  // ——— Admin panel: managers created there are gated too; other roles and existing users are not ———
  const adminUsersRoute = await import("@/app/api/admin/users/route");
  const adminCookie = `${session.getSessionCookieName()}=${session.createSessionToken({ id: "admin-default", login: "admin", name: "Админ", accessLevel: "admin" })}`;
  const ropCookie = `${session.getSessionCookieName()}=${session.createSessionToken({ id: "user-rop", login: "rop", name: "Ольга РОП", accessLevel: "rop" })}`;
  const createViaAdmin = (cookie: string, body: Record<string, unknown>) =>
    adminUsersRoute.POST(
      new Request("http://localhost/api/admin/users", {
        method: "POST",
        headers: { "content-type": "application/json", cookie },
        body: JSON.stringify(body)
      })
    );
  const createdMop = await createViaAdmin(adminCookie, { login: "admin-made-mop", password: "password123", name: "Создан админом", accessLevel: "mop" });
  assert.equal(createdMop.status, 201, "admin creates a manager");
  const createdMopUser = ((await createdMop.json()) as { user: { id: string } }).user;
  const storedMop = await authStore.findUserById(createdMopUser.id);
  assert.equal(storedMop?.onboardingRequired, true, "manager created by admin gets the quiz gate");
  assert.equal(gate.userNeedsOnboarding(storedMop), true);
  assert.equal(gate.toSessionUserWithGate(storedMop!).ob, 1, "their session carries the gate");

  const createdByRop = await createViaAdmin(ropCookie, { login: "rop-made-mop", password: "password123", name: "Создан РОПом", accessLevel: "mop" });
  assert.equal(createdByRop.status, 201, "rop creates a manager");
  const createdByRopUser = ((await createdByRop.json()) as { user: { id: string } }).user;
  assert.equal((await authStore.findUserById(createdByRopUser.id))?.onboardingRequired, true, "manager created by ROP gets the quiz gate");

  const createdAdmin = await createViaAdmin(adminCookie, { login: "admin-made-rop", password: "password123", name: "Новый РОП", accessLevel: "rop" });
  assert.equal(createdAdmin.status, 201);
  const createdRopUser = ((await createdAdmin.json()) as { user: { id: string } }).user;
  assert.equal((await authStore.findUserById(createdRopUser.id))?.onboardingRequired ?? false, false, "non-manager roles are not gated");

  // Editing an existing manager in the admin panel does not switch the gate on.
  const editOld = await adminUsersRoute.PUT(
    new Request("http://localhost/api/admin/users", {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: adminCookie },
      body: JSON.stringify({ id: "user-old", name: "Старый менеджер (правка)" })
    })
  );
  assert.equal(editOld.status, 200);
  assert.equal((await authStore.findUserById("user-old"))?.onboardingRequired ?? false, false, "editing an existing manager keeps them ungated");

  // Admins can review finals at /start/review (no ROP accounts in prod).
  assert.equal(access.canAccessRoute("admin", "/start/review"), true, "admin can open the review page");
  const adminReview = await import("@/app/api/onboarding/review/route");
  const adminReviewRes = await adminReview.GET(new Request("http://localhost/api/onboarding/review", { headers: { cookie: adminCookie } }));
  assert.equal(adminReviewRes.status, 200, "admin can list finals for review");


  // ——— ROP never goes through the quiz; ROP sees everything admin sees except admin-only config ———
  for (const level of ["rop", "admin"] as const) {
    assert.equal(gate.userNeedsOnboarding({ accessLevel: level, onboardingRequired: true, onboardingPassedAt: null }), false, `${level} user is never gated`);
    assert.equal(gate.sessionNeedsOnboarding({ accessLevel: level, ob: 1 }), false, `${level} cookie with leftover ob flag is not gated`);
    assert.equal(gate.toSessionUserWithGate({ id: "x", login: "x", name: "x", accessLevel: level, onboardingRequired: true }).ob, undefined, `${level} login never gets the gate flag`);
    assert.equal(access.homePathForSession({ accessLevel: level, ob: 1 }), "/hub", `${level} lands in the cabinet`);
  }
  assert.equal(gate.sessionNeedsOnboarding({ accessLevel: "mop", ob: 1 }), true, "gated manager is still gated");

  const allPages = ["/hub", "/os", "/analytics", "/ad-analytics", "/predictive", "/rop", "/rop/conversations", "/training", "/training/supervisors", "/products", "/product", "/motivation", "/utm", "/sales", "/sales/payroll", "/marketing", "/finance", "/me", "/digital-twin", "/start", "/start/review", "/admin/users"];
  for (const page of allPages) {
    assert.equal(access.canAccessRoute("rop", page), true, `rop can open ${page}`);
  }
  // Judgment calls kept admin-only: partner-program admin, training content editor, partner cabinet.
  for (const page of ["/admin/partners", "/training/admin", "/partners"]) {
    assert.equal(access.canAccessRoute("rop", page), false, `rop has no access to ${page} (admin-only by decision)`);
    assert.equal(access.canAccessRoute("admin", page), true);
  }

  // Promoting a gated manager to ROP clears the stored requirement.
  const promote = await adminUsersRoute.PUT(
    new Request("http://localhost/api/admin/users", {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: adminCookie },
      body: JSON.stringify({ id: createdMopUser.id, accessLevel: "rop" })
    })
  );
  assert.equal(promote.status, 200, "admin promotes a manager to ROP");
  const promoted = await authStore.findUserById(createdMopUser.id);
  assert.equal(promoted?.accessLevel, "rop");
  assert.equal(promoted?.onboardingRequired ?? false, false, "promotion to ROP clears onboardingRequired");
  assert.equal(gate.userNeedsOnboarding(promoted), false);

  // Direct store call: creating a ROP with onboardingRequired=true does not store the flag.
  const directRop = await authStore.createUser({ login: "direct-rop", password: "password123", name: "РОП", accessLevel: "rop", onboardingRequired: true });
  assert.equal((await authStore.findUserById(directRop.id))?.onboardingRequired ?? false, false, "ROP created with the flag is not gated");

  // Stale cookie: manager logged in while gated (cookie mop + ob=1), then promoted to ROP.
  const refresh = await import("@/lib/auth/session-refresh");
  const meRoute = await import("@/app/api/auth/me/route");
  const byRopUser = await authStore.findUserById(createdByRopUser.id);
  assert.equal(byRopUser?.onboardingRequired, true);
  const staleCookie = `${session.getSessionCookieName()}=${session.createSessionToken({ id: createdByRopUser.id, login: "rop-made-mop", name: "Создан РОПом", accessLevel: "mop", ob: 1 })}`;
  assert.equal(gate.sessionNeedsOnboarding(session.readSessionCookie(staleCookie)), true, "before promotion the cookie is gated");
  await authStore.updateUser({ id: createdByRopUser.id, accessLevel: "rop" });
  const meRes = await meRoute.GET(new Request("http://localhost/api/auth/me", { headers: { cookie: staleCookie } }));
  assert.equal(meRes.status, 200);
  const meBody = (await meRes.json()) as { user: { accessLevel: string; ob?: 1 } };
  assert.equal(meBody.user.accessLevel, "rop", "/api/auth/me returns the stored role");
  assert.equal(meBody.user.ob, undefined);
  const setCookie = meRes.headers.get("set-cookie") ?? "";
  assert.ok(setCookie.startsWith(`${session.getSessionCookieName()}=`), "/api/auth/me re-issues a stale cookie");
  const reissued = session.readSessionCookie(setCookie.split(";")[0]);
  assert.equal(reissued?.accessLevel, "rop", "re-issued cookie has role ROP");
  assert.equal(reissued?.ob, undefined, "re-issued cookie has no gate");
  assert.equal(gate.sessionNeedsOnboarding(reissued), false);
  const freshAgain = await refresh.refreshSessionFromStore(reissued!);
  assert.equal(freshAgain.setCookie, null, "fresh cookie is not re-issued again");

  // Stale cookie the other way: approved manager whose cookie still has ob=1.
  const approvedStale = await refresh.refreshSessionFromStore({ id: "user-new", login: "new", name: "N", accessLevel: "mop", ob: 1 });
  assert.ok(approvedStale.setCookie, "approved manager's gated cookie is refreshed");
  assert.equal(approvedStale.session.ob, undefined);

  // Review list does not show users promoted to ROP.
  const promotedReviewRows = await service.listForReview();
  assert.ok(!promotedReviewRows.some((row) => row.userId === createdByRopUser.id || row.userId === createdMopUser.id), "promoted ROPs are not in the review list");

  console.log("onboarding-quiz tests passed");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

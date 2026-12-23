import test from "node:test";
import assert from "node:assert/strict";
import { EMPTY_FORM, validateSurvey, toPayload, saveSurvey } from "./survey.js";

const valid = {
  studentId: " 20270001 ",
  email: " STUDENT@example.com ",
  englishName: " Student Example ",
  university: " Example University ",
  skiLevel: "beginner",
  consent: true,
};

test("all required answers, including ski level and consent, must be supplied", () => {
  assert.equal(Object.keys(validateSurvey(EMPTY_FORM)).length, 6);
  assert.deepEqual(validateSurvey(valid), {});
  assert.ok(validateSurvey({ ...valid, englishName: "   " }).englishName);
  assert.ok(validateSurvey({ ...valid, consent: "true" }).consent);
});

test("invalid email, student ID and unrecognized ski levels are rejected", () => {
  assert.ok(validateSurvey({ ...valid, email: "not-an-email" }).email);
  assert.ok(validateSurvey({ ...valid, studentId: "123 456" }).studentId);
  assert.ok(validateSurvey({ ...valid, skiLevel: "expert" }).skiLevel);
  assert.ok(
    validateSurvey({ ...valid, university: "A".repeat(201) }).university,
  );
  for (const skiLevel of ["beginner", "intermediate", "advanced"])
    assert.deepEqual(validateSurvey({ ...valid, skiLevel }), {});
});

test("payload normalizes inputs without losing leading zeros in student IDs", () => {
  const payload = toPayload({ ...valid, studentId: " 001abc " });
  assert.equal(payload.student_id, "001ABC");
  assert.equal(payload.email, "student@example.com");
  assert.equal(payload.english_name, "Student Example");
  assert.equal(payload.camp_date, "2027-01-23");
  assert.equal(payload.privacy_consent, true);
  assert.equal("created_at" in payload, false);
});

test("saving only inserts a validated response and propagates database failures", async () => {
  let received;
  const client = {
    from(table) {
      assert.equal(table, "ski_camp_responses");
      return {
        async insert(payload) {
          received = payload;
          return { error: null };
        },
      };
    },
  };
  await saveSurvey(client, valid);
  assert.deepEqual(received, toPayload(valid));
  await assert.rejects(saveSurvey(null, valid), /not-configured/);
  await assert.rejects(saveSurvey(client, EMPTY_FORM), /invalid-survey/);
  const dbError = { code: "23505" };
  await assert.rejects(
    saveSurvey(
      { from: () => ({ insert: async () => ({ error: dbError }) }) },
      valid,
    ),
    (error) => error === dbError,
  );
});

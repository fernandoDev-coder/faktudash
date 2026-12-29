import test from "node:test";
import assert from "node:assert/strict";
import { approvedOwner, measurementId } from "../lib/analytics-config.ts";
import { startMeasurement, stopMeasurement, consentKey, canonical, recordDecision, preference, isPublicMeasurementPath } from "../lib/measurement.ts";

test("measurement requires both production flags and the configured public stream", () => {
  const keys = ["VERCEL_ENV", "APP_ENV", "NEXT_PUBLIC_GA_MEASUREMENT_ID"];
  const before = keys.map(k=>process.env[k]);
  try {
    for (const [vercel,app] of [["preview","production"],["production","test"],["development","production"],["production",""]]) {
      process.env.VERCEL_ENV = vercel;
      process.env.APP_ENV = app;
      assert.equal(measurementId(), null);
    }
    process.env.VERCEL_ENV = process.env.APP_ENV = "production";
    for (const invalid of ["", "G-", "invalid", "G-!"]) {
      process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = invalid;
      assert.equal(measurementId(), null);
    }
  } finally {
    keys.forEach((key,i)=>{ if (before[i] === undefined) delete process.env[key]; else process.env[key]=before[i]; });
  }
});

test("consent cannot enable private, unknown or authentication routes", () => {
  const keys = ["location", "localStorage", "document"];
  const original = keys.map(k => Object.getOwnPropertyDescriptor(globalThis,k));
  try {
    let path;
    const saved = JSON.stringify(recordDecision(true));
    Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:key=>key===consentKey?saved:null}});
    Object.defineProperty(globalThis,"location",{configurable:true,value:{origin:canonical,get pathname(){return path;}}});
    Object.defineProperty(globalThis,"document",{configurable:true,get(){throw new Error("Tag creation attempted");}});
    for (path of ["/admin","/dashboard","/clients","/budgets","/settings/company/logo","/expenses","/invoices/42","/login","/register","/auth/callback","/legal/privacidad","/pricing/other","/support","/unknown"]) {
      assert.equal(isPublicMeasurementPath(path), false);
      startMeasurement(path,process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "");
    }
    stopMeasurement();
  } finally {
    keys.forEach((key,i)=>{if(original[i])Object.defineProperty(globalThis,key,original[i]);else delete globalThis[key];});
  }
});

test("the public identity is hidden and GA stays off until legal approval and both role inboxes are present", () => {
  const values = {
    VERCEL_ENV: "production", APP_ENV: "production", LEGAL_PUBLICATION_APPROVED: "true",
    LEGAL_OWNER_NAME: "EntidadSinteticaQA", LEGAL_NIF_REVIEW: "not_required", LEGAL_ADDRESS_REVIEW: "not_required",
    NEXT_PUBLIC_LEGAL_CONTACT_EMAIL: "legal@faktudash.com",
    NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL: "privacidad@faktudash.com",
  };
  const saved = process.env;
  try {
    const legacy = { LEGAL_TAX_ID: "private-tax", LEGAL_ADDRESS: "private-address", LEGAL_REGISTRY: "private-register", LEGAL_OWNER_TYPE: "old-type" };
    process.env = {...saved,...values,...legacy};
    assert.deepEqual(approvedOwner(), { name: values.LEGAL_OWNER_NAME });
    for (const key of ["LEGAL_NIF_REVIEW", "LEGAL_ADDRESS_REVIEW"]) {
      for (const outcome of [undefined, "pending", "required", "true", "unknown"]) {
        if (outcome === undefined) delete process.env[key];
        else process.env[key] = outcome;
        assert.equal(approvedOwner(), null, key);
        assert.equal(measurementId(), null, key);
      }
      process.env[key] = values[key];
    }
    for(const key of Object.keys(values)){
      process.env[key] = " ";
      assert.equal(approvedOwner(),null,key);
      assert.equal(measurementId(),null,key);
      process.env[key] = values[key];
    }
    process.env.NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL = "forward@example.invalid";
    assert.equal(approvedOwner(),null);
    process.env = {...saved,...values,LEGAL_PUBLICATION_APPROVED:"false"};
    assert.equal(measurementId(),null);
    assert.equal(approvedOwner(),null);
    process.env = {...saved,...values,VERCEL_ENV:"preview"};
    assert.equal(approvedOwner(),null);
  } finally { process.env = saved; }
});

test("only current, timestamped visitor choices can enable analytics", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis,"localStorage");
  let value;
  try {
    Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:key=>key===consentKey?JSON.stringify(value):null}});
    for (const invalid of [null, true, {analytics:true,expires:Date.now()+60000}, {...recordDecision(true),version:1},
      {...recordDecision(true),decidedAt:0}, {...recordDecision(true),expires:1}, {...recordDecision(true),analytics:"yes"}]) {
      value=invalid;
      assert.equal(preference(),null);
    }
    for (const allowed of [false,true]) {
      value=recordDecision(allowed);
      assert.equal(preference()?.analytics,allowed);
    }
  } finally {
    if(original)Object.defineProperty(globalThis,"localStorage",original);
    else delete globalThis.localStorage;
  }
});

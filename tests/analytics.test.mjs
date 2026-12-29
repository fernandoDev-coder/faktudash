import test from "node:test";
import assert from "node:assert/strict";
import { measurementId } from "../lib/analytics-config.ts";
import { startMeasurement, stopMeasurement, consentKey, canonical } from "../lib/measurement.ts";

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
    const saved = JSON.stringify({analytics:true, expires:Date.now()+60000});
    Object.defineProperty(globalThis,"localStorage",{configurable:true,value:{getItem:key=>key===consentKey?saved:null}});
    Object.defineProperty(globalThis,"location",{configurable:true,value:{origin:canonical,get pathname(){return path;}}});
    Object.defineProperty(globalThis,"document",{configurable:true,get(){throw new Error("Tag creation attempted");}});
    for (path of ["/admin","/dashboard","/clients","/budgets","/settings/company/logo","/expenses","/invoices/42","/login","/register","/auth/callback","/legal/privacidad","/pricing/other","/unknown"]) {
      startMeasurement(path,process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "");
    }
    stopMeasurement();
  } finally {
    keys.forEach((key,i)=>{if(original[i])Object.defineProperty(globalThis,key,original[i]);else delete globalThis[key];});
  }
});

# Strudel Experiments 01 — Low-Level Design (LLD)

## 1) Scope

This document defines the low-level design for the current Strudel workspace as a local composition + sample-serving toolchain.

In scope:

- Strudel tune runtime files
- Local sample server integration
- Validation and smoke-test scripts
- npm command surface for repeatable workflows

Primary implementation files:

- package.json
- scripts/sampler-smoke.js
- scripts/validate-sample-refs.js
- tracks/one.strudel.js
- tracks/two.strudel.js
- tracks/time.strudel.js
- tracks/tutorial.strudel.js

---

## 2) System Context

The project runs in three cooperating layers:

1. Composition runtime (Strudel VS)
   - Evaluates .strudel.js files (located under tracks/)
   - Plays synth/sample patterns
   - Built-in sounds (bd, sd, hh, sawtooth, triangle, square, etc.) need no server
   - Supports optional remote prebake loading

2. Local sample serving (@strudel/sampler)
   - Serves local audio files from the samples directory
   - Exposes sample map and assets via localhost HTTP endpoint

3. Quality gates (Node scripts)
   - Smoke check for endpoint + JSON validity
   - Static validation of sample names referenced in Strudel files

---

## 3) High-Level Architecture

### 3.1 Components

A) Strudel Tune Files (tracks/)

- tracks/one.strudel.js — "Late Night Drive" layered synth + drums
- tracks/two.strudel.js — distorted variant of Late Night Drive
- tracks/time.strudel.js — Pink Floyd "Time" approximation
- tracks/tutorial.strudel.js — prebake-based tutorial experiments (loads Switch Angel's prebake via fetch+eval)

B) Sample Server

- npm script: samples
- Binary: sampler (from @strudel/sampler)
- Serving root: http://localhost:5432

C) Health/Validation Scripts

- scripts/sampler-smoke.js
- scripts/validate-sample-refs.js

D) Orchestration

- npm scripts in package.json

### 3.2 Data Interfaces

1. Sample map endpoint

- URL: default http://localhost:5432
- Expected payload: JSON object
- Optional key: \_base
- Sound keys: all keys except \_base

2. Strudel source scanner

- Input: all \*.strudel.js files (recursive from project root, including tracks/)
- Extraction target: symbols used in s("...") calls
- Note: the validator currently scans s("...") only; direct sound("...") calls are not extracted

---

## 4) Directory Structure and Responsibilities

- package.json
  - Tooling entrypoint
  - Script orchestration
  - Dependency declaration

- scripts/sampler-smoke.js
  - HTTP reachability + JSON shape validation

- scripts/validate-sample-refs.js
  - Static scan of Strudel files
  - Symbol extraction and consistency check

- tracks/
  - Strudel tune files
  - Each file is a self-contained composition
  - Current tracks use built-in synths/drums; no local samples required

- samples/
  - Local sample repository (git-ignored)
  - Folder names become playable sound keys
  - Current scaffold:
    - samples/kick
    - samples/snare
    - samples/hh

- \*.strudel.js (under tracks/)
  - Composition and playback logic
  - May include prebake bootstrap and layered patterns

---

## 5) Runtime Flows

### 5.1 Initialization Flow

1. npm run samples:init
2. Add audio files into samples subfolders
3. npm run samples
4. Strudel file loads local sample map with:
   await samples(String.raw`http://localhost:5432`)

### 5.2 Verification Flow

1. npm run samples:smoke
   - Confirms endpoint returns HTTP 200 + valid JSON object
2. npm run samples:validate
   - Compares symbols from s("...") with server sample map
3. npm run samples:check
   - Executes smoke then validate
4. npm run samples:preflight
   - Executes check + next-step reminder

### 5.3 Live-Coding Flow

1. Evaluate Strudel code in editor
2. Runtime resolves synth/sample symbols
3. Missing sample symbol -> runtime error (sound not found)
4. Validator intended to catch these before evaluation

---

## 6) Module-Level LLD

### 6.1 scripts/sampler-smoke.js

Responsibilities:

- Load endpoint URL from STRUDEL_SAMPLES_URL or default localhost
- Validate URL syntax
- Perform HTTP GET
- Enforce statusCode === 200
- Parse JSON body
- Validate object payload shape
- Print loaded sound key count

Error handling:

- Invalid URL -> exit 1
- Request/network error -> exit 1
- Timeout -> exit 1
- Non-200 -> exit 1
- Invalid JSON -> exit 1
- Non-object payload -> exit 1

Success output:

- Server reachable + key count (excluding \_base)

### 6.2 scripts/validate-sample-refs.js

Responsibilities:

- Recursively enumerate \*.strudel.js files
- Ignore hidden dirs and node_modules
- Extract symbols from s("...") via regex
- Normalize indexed tokens (e.g., hh:2 -> hh)
- Fetch sample map from endpoint
- Compare used symbol set vs available sample key set
- Report missing names with file provenance

Internal functions:

- listStrudelFiles(dir)
- extractSampleRefs(source)
- loadSampleMap(urlString)
- main()

Failure semantics:

- Any missing symbol -> non-zero exit
- Endpoint or JSON issues -> non-zero exit

---

## 7) npm Script Contract

From package.json:

- samples
  - Start local sample server from samples directory

- samples:init
  - Scaffold starter sample folders

- samples:smoke
  - Run endpoint/JSON smoke check

- samples:validate
  - Run static sample symbol consistency check

- samples:check
  - Run smoke + validate in sequence

- samples:preflight
  - Run checks + print next action note

Operational expectation:

- samples server should remain running while composing

---

## 8) Current Constraints and Known Gaps

1. Empty sample map when no local files exist

- Smoke passes with 0 keys
- Validate fails for any referenced names

2. Mixed runtime symbol sources

- Some symbols may come from Strudel built-ins or prebake helpers
- Current validator treats all s("...") symbols as local-map required
- Tunes using sound("...") instead of s("...") are not scanned by the validator

3. sound() vs s() coverage gap

- Most included tracks use sound("..."), which the validator regex does not match
- Validator currently only catches s("...") references
- This is acceptable while tunes use built-in sounds only

4. Browser-oriented helpers in tutorial code

- Some tutorial patterns/functions may be browser REPL specific
- VS Code runtime behavior may differ

---

## 9) Design Decisions

1. Use @strudel/sampler instead of custom server by default
   Rationale:

- Minimal setup
- Convention-aligned with Strudel ecosystem
- Lower maintenance overhead

2. Keep health and validation as separate scripts
   Rationale:

- Better diagnostics
- Faster triage of endpoint vs symbol errors

3. Keep endpoint configurable via env var
   Rationale:

- Supports alternate ports/hosts without code changes

---

## 10) Extensibility Plan

Near-term enhancements:

1. Mixed-mode validator
   - Ignore known built-ins and configurable allowlist
2. Validation scope controls
   - Include/exclude glob patterns
3. Report output modes
   - Human-readable + JSON for CI
4. Seed command
   - Optional script to download a small starter sample set

Longer-term enhancements:

1. CI integration for pre-merge checks
2. Versioned sample manifest lock
3. Optional custom API layer only if advanced requirements emerge

---

## 11) Testing Strategy

### 11.1 Script-level checks

- Smoke script
  - Invalid URL
  - Unreachable host
  - Non-200 response
  - Invalid JSON
  - Valid empty map

- Validator script
  - No strudel files
  - Valid symbols
  - Missing symbols
  - Indexed symbols (name:n)

### 11.2 Integration checks

- Server up + empty sample folders -> smoke pass, validate fail
- Server up + populated folders -> smoke pass, validate pass (if symbols align)

### 11.3 Manual E2E checks

1. Start server
2. Run samples:preflight
3. Evaluate tune in editor
4. Confirm no runtime sound-not-found for intended names

---

## 12) Operational Runbook

Daily workflow:

1. npm run samples
2. npm run samples:check
3. Live-code in Strudel file

Before sharing/changing tunes:

1. npm run samples:preflight
2. Resolve missing symbol reports

Troubleshooting quick map:

- Smoke fails -> endpoint/network/server issue
- Validate fails -> sample naming mismatch
- Runtime sound-not-found -> tune uses symbol not available at runtime

---

## 13) Security and Reliability Notes

- Localhost-only sample serving reduces external attack surface
- Remote prebake execution via eval is trusted-code dependent; pin URLs to trusted sources
- Validation scripts fail fast and do not mutate data
- Timeout handling avoids hanging checks

---

## 14) Acceptance Criteria (Current Baseline)

1. npm project initialized with sampler dependency
2. Local sample server starts via npm script
3. Smoke script validates endpoint + JSON object
4. Validator script reports missing sample symbols with file context
5. Combined checks run through npm script chain

Status:

- Implemented and runnable in current workspace
- All included tunes play with built-in sounds; sample server optional

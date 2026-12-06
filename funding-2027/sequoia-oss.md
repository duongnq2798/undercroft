# Sequoia Open Source Fellowship — draft answers

Form: Typeform "OSS intake" embedded at https://sequoiacap.com/oss#apply (form.typeform.com/to/P9damv8V)
Rolling applications, 2–3 fellows per year, location-agnostic, stipend for 6–12 months of living costs, no equity.
Bar: "open source creators and projects that have real world adoption". Past fellows: FastAPI (tiangolo), vLLM, Chatbot Arena.
**Honest fit: low.** Probarion has no outside users yet. Applying costs nothing, but expect a no unless adoption grows.

Project chosen: **Probarion** (most complete, MIT, published npm packages, MCP registry listing).

---

1. **Name**
Nguyen Quoc Duong

2. **LinkedIn Profile or Twitter**
https://x.com/duongngdev

3. **Link to project(s)?**
https://github.com/probarion/probarion

4. **Are you the primary maintainer?**
Yes

5. **Who else is on the core team behind your project?**
No one else. I am the sole maintainer. I build with Claude Code as a coding assistant, and the README says so.

6. **How long have you been working on it?**
Since October 2026: design specs on 21 October, first commit on 1 November. It grew out of two earlier agent-payment projects I started in late September. I have been building software for seven years.

7. **Are you already supported by any other organizations?** (Yes/No only on the live form)
No
_(no grants or investment; the Mozilla LOI is pending, not support. If Sequoia contacts you, mention it.)_

**Status: all 8 answers typed into the Typeform (direct URL form.typeform.com/to/P9damv8V). NOT submitted. You press Submit (or Ctrl+Enter) yourself.**

8. **What would this funding enable you to accomplish?**
Probarion lets an AI agent pay for things without being able to choose who gets paid. The owner sets a mandate with the payee, caps, uses and expiry. The agent's key can call only one spend function, and that function has no recipient field. Large payments wait for a person. Every decision goes into a signed, hash-chained log that anyone can check with `npx probarion verify`.

Today it is a working prototype on NEAR mainnet with five npm packages and an MCP server in the official registry. It has no outside users, and no one has audited it.

The funding would give me 6–12 months to make it useful beyond my own demos:
- separate the policy engine and the audit-log verifier from NEAR, so any agent framework or payment rail can use them;
- fix the known gaps in my threat model (both keys sit in one MCP process, the approver can be the owner, payments can be split under the approval limit);
- pay for an independent security review;
- get it running with a few small teams who already let agents handle money.

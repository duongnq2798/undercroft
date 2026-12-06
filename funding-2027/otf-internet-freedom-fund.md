# OTF Internet Freedom Fund — concept note draft

Portal: https://apply.opentech.fund/internet-freedom-fund-concept-note/ — **requires an OTF account (you sign up and log in yourself; password/passkey + 2FA).**
Rolling. Concept notes are reviewed at the start of each month; reply in about 6–8 weeks. Only competitive ones are invited to a full proposal.
Awards are $10k–$900k for up to 24 months. The ideal range is $50k–$200k over 6–12 months. These are performance-based contracts paid in USD after each deliverable, with US-government contract terms.
Eligibility: individuals 18+, any nationality. No support for applicants in countries under US trade or export sanctions; Viet Nam is not under comprehensive OFAC sanctions, but confirm with hello@opentech.fund.
No word limits are stated for the concept note. Keep answers short.

## ⚠️ Decide before applying: personal safety
OTF is funded by the US Congress and its mission is "internet freedom". In Viet Nam, taking US-government money for internet-freedom or digital-security work can draw attention from the authorities. OTF's own proposal guide asks how you will protect your safety. Only apply if you are comfortable with that. OTF publishes a PGP key if you want to ask questions privately first.

## Fit
Medium. OTF funds "digital security" work and open-source tools for people at risk. The payments angle matters less here. The relevant threat is AI assistants connected to the inboxes and files of journalists and human-rights groups: a single crafted email can make the agent leak contacts or send messages. So this draft reframes the Open Agent Security Kit around that threat.

---

**1. Project title**
Open Agent Security Kit: keeping AI assistants from leaking what at-risk groups trust them with

**2. Describe your project in 1–3 sentences.**
An open-source, self-hostable gateway and test kit that sits between an AI assistant and the tools it can use (email, files, messaging, payments). It enforces what the assistant may do outside the model, holds risky actions for a person, and keeps a log the group can verify itself. A small newsroom or rights group can then use AI assistants without handing a stranger's email the power to exfiltrate their contacts.

**3. What problem will your project address?**
Journalists, human-rights defenders and small civil-society groups are starting to connect AI assistants to their inboxes, documents and messaging tools, often through MCP servers or vendor integrations. These assistants follow instructions hidden in the content they read. A crafted email or web page can make an assistant forward a contact list, search old messages for a source's name, or send a message on the group's behalf. Large companies have security teams to test and constrain these systems. Small groups at risk have nothing they can check, and the vendor's log is the only record of what happened. Existing guardrail and gateway projects are built for enterprise platform teams and assume someone will run and tune them full time.

**4. If this project is funded, what form will it take?**
Technology development (open-source tool), plus applied research (an open threat model and public test scenarios).

**5. Give a brief overview of the activities in this project.**
- Threat model: interview digital-security trainers and 10–15 small newsrooms and rights groups about which assistants and integrations they use or avoid, and publish an open threat model of agent-based data exfiltration.
- Policy gateway: a self-hostable gateway in front of MCP servers and tool calls. It enforces plain-language rules outside the model: which contacts may be emailed, which folders may be read, no bulk export. It also flags when a connected tool's description or behavior silently changes.
- Human approval: consequential actions (sending, sharing, paying, deleting) wait for a person on a phone.
- Verifiable log: a signed, hash-chained record of every tool call, checkable offline, so a group does not depend on the vendor's account of what happened.
- Test kit: a public set of injection scenarios (malicious emails, documents, web pages) that a trainer can run against a group's assistant in an afternoon.
- Independent security audit (ideally via OTF's Security Lab), documentation, and pilots with 3–5 groups through digital-security helpdesks.

**6. Are there similar projects that exist already? How is your project different or complementary?**
Open-source MCP gateways (Docker MCP Gateway, Lasso), scanners (Invariant/Snyk mcp-scan), guardrail frameworks (NeMo Guardrails, LlamaFirewall), Microsoft's Agent Governance Toolkit, and injection benchmarks (AgentDojo) already exist. They are built for companies with platform teams, and their logs are checked by the same operator who writes them. This project builds on them where possible and adds what at-risk groups lack: rules a non-specialist can read, a deployment one volunteer can run, logs an outsider can verify, and a test kit a digital-security trainer can carry from group to group. It reuses ideas I have already shipped in Probarion, where an AI agent's payment call has no recipient field at all, so manipulated input cannot redirect money.

**7. How long do you estimate activities will take?**
12 months.

**8. How much funding do you estimate you will need? (USD)**
$75,000 _(**ASK**: confirm. This assumes about $60k for your time over 12 months and about $15k for pilots, infrastructure and travel. The audit could come through OTF's Security Lab.)_

**9. Who would benefit from this project?**
Small independent newsrooms, human-rights defenders, civil-society organizations and the digital-security trainers and helpdesks who support them, especially groups that are adopting AI assistants without any security staff.

**10. Where are your intended users, or audiences located?**
Global; first pilots with groups in the Global South, reached through digital-security helpdesks and trainer networks. _(**ASK**: whether to name Southeast Asia or Viet Nam. Naming them may raise your profile with local authorities.)_

**11. What is your name?**
Nguyen Quoc Duong _(OTF allows contracts with individuals; confirm you are fine using your legal name)_

**12. What email address should we use to contact you?**
duongnq27.98@gmail.com

**13. Why are you, and your team members, the right people to work on this project?**
I am an independent developer with seven years of experience building software, working alone. Over the past three months I have built and deployed systems that put hard limits around AI agents:
- Probarion: on NEAR mainnet; spending mandates, a one-function agent key, held approvals, and a hash-chained Ed25519 log anyone can verify; MCP server in the official registry; open source, MIT.
- Vestiarion: an AI bookkeeper whose prompt-injection tests fail the build if a wrong transfer gets through; joint 3rd place at the Tameion Agents Hackathon.
- Maat: an AI trading agent whose refusals are written on-chain.

Each project publishes its threat model and what it does not yet prove. None is audited yet. I build with AI coding tools and say so in my READMEs.

**14. Proposed start date**
Only required for convenings; skip.

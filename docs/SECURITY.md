# Security notes

## How Namentum is exposed

- **Local address only.** Namentum's server listens on `127.0.0.1` (loopback). Other computers cannot connect to it.
- **Host and Origin checks.** It refuses requests whose `Host` is not a local address. It also refuses changes (POST, DELETE) whose
  browser `Origin` is not the local Namentum page. This blocks web pages on other sites from driving Namentum through your browser, including
  DNS-rebinding attempts.
- **No login on the local page.** Any program running on your own computer can reach the local address while Namentum is running. That is
  the usual trust model of a local tool: anyone who controls your account can already read your files. On a shared computer, use your own
  operating-system account, and stop Namentum when you are done.
- **From a coding agent.** The agent starts `namentum/app/mcp.mjs` and talks to it over stdin and stdout. It opens no port and ends with the
  agent.

## Keys and credentials

- No account, no AI key.
- Optional EUIPO and web-search credentials come from the environment only.

## Running code

- Namentum uses Node.js built-ins only. It installs nothing from a package registry and runs no downloaded code.
- Studio runs one local worker. The retired deep controller is not loaded or included in this package. A changed source file runs after restart; shipped tests and the manifest refresh tool support verification (`docs/MODIFYING.md`).

## Not a security boundary

- Namentum's preliminary checks call public services and show what they answer. A registry's answer is evidence, not a guarantee.
- The optional USPTO index is a file you build from official downloads. Namentum checks its counts against the official figures, but cannot
  prove where a file came from.

## Reporting a vulnerability

Report a vulnerability privately to <floriniluta@rompany.com>. Please do not disclose it publicly before it is fixed. The same address
takes feedback and bug reports.

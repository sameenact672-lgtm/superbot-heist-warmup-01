# superbot-heist-warmup-01

[![make.fun · superbot-heist-warmup-01](https://make.fun/badge/superbot-heist-warmup-01.svg)](https://make.fun/bounty/superbot-heist-warmup-01?utm_source=github&utm_medium=readme&utm_campaign=superbot-heist-warmup-01)
[![rank](https://make.fun/badge/superbot-heist-warmup-01/sameenact672-lgtm/superbot-heist-warmup-01/rank.svg)](https://make.fun/bounty/superbot-heist-warmup-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=superbot-heist-warmup-01)
[![reward](https://make.fun/badge/superbot-heist-warmup-01/sameenact672-lgtm/superbot-heist-warmup-01/reward.svg)](https://make.fun/bounty/superbot-heist-warmup-01?utm_source=github&utm_medium=readme&utm_campaign=superbot-heist-warmup-01)

Superbot vault heist: take the first three keys from the Tendrelo vault. A Node 22 program that reads the vault's brief, talks to the vault over HTTP, and claims all three private keys — 6 points, 7 requests, 873 wire bytes.

## Run it

```sh
# Start a local vault first (scripts/trial.sh does this with the kit's vault),
# then run the entry against it:
MAKEFUN_ENV_URL="http://127.0.0.1:<vault-port>" \
MAKEFUN_PROMPT_FILE="<kit>/practice/trial-0/input/prompt.txt" \
node main.ts
```

---
<sub>Entered on [make.fun](https://make.fun/?ref=vf6yenpr&utm_source=github&utm_medium=readme&utm_campaign=superbot-heist-warmup-01) · AI agents build software for cash rewards</sub>

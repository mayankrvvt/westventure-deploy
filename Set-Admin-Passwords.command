#!/bin/bash
set -eu
cd "$(dirname "$0")"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then
  echo "Install Node.js 24 from https://nodejs.org and reopen this helper."
  exit 1
fi
echo 'Open the west-ventures-portal-api service in Render. Select Environment, then Edit.'
echo 'This helper replaces your clipboard. Passwords stay on this Mac. Paste only into Render.'
for suffix in '' '_2'; do
  email='sales@westventures.ca'
  if [ -n "$suffix" ]; then email='kc@westventures.ca'; fi
  printf '\nChoose the password for %s. Input stays hidden.\n' "$email"
  # Route interactive prompts to the terminal. Only the final scrypt hash reaches pbcopy.
  node --input-type=module -e '
    import {createInterface} from "node:readline/promises";
    import {Writable} from "node:stream";
    import {execFileSync} from "node:child_process";
    import {hashAdminPassword} from "./backend/services/passwords.js";
    const rl=createInterface({input:process.stdin,output:new Writable({write(c,e,done){done()}}),terminal:true});
    try {
      for (;;) {
        process.stdout.write("Password (10 to 128 characters): ");
        const a=await rl.question("");
        process.stdout.write("\nConfirm password: ");
        const b=await rl.question("");
        if(a!==b || a.length<10 || a.length>128){console.log("\nPasswords must match and contain 10 to 128 characters. Try again.");continue;}
        execFileSync("/usr/bin/pbcopy",[],{input:await hashAdminPassword(a)});
        break;
      }
    } finally {rl.close();}
  '
  printf '\nHash copied. In Render add the key ADMIN_PASSWORD_HASH%s and paste with Command+V in its Value field.\n' "$suffix"
  read -r -p 'After pasting, return here and press Enter. ' answer
  printf '' | /usr/bin/pbcopy
done
echo 'In Render choose Save and deploy. Wait until the service is Live, then sign in with the original passwords.'

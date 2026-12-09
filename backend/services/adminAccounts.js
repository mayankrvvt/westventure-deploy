// The environment allowlist controls access even after a password reset.
export function adminAccounts(env=process.env) {
  const result=new Map();
  for (const suffix of ["","_2"]) {
    const email=env["ADMIN_EMAIL"+suffix]?.trim().toLowerCase();
    if(email) result.set(email,env["ADMIN_PASSWORD_HASH"+suffix] || "");
  }
  return result;
}

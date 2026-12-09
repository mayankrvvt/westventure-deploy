// Optional HTTPS delivery for hosts without outbound SMTP.
export async function sendHttpMail(env,message) {
  const from=env.SMTP_FROM_EMAIL;
  if(!from) throw new Error("Configure a verified sender.");
  const response=await fetch("https://api.resend.com/emails",{
    method:"POST",signal:AbortSignal.timeout(15000),
    headers:{Authorization:"Bearer "+env.RESEND_API_KEY,"Content-Type":"application/json"},
    body:JSON.stringify({from,...message})
  });
  if(!response.ok) throw new Error("Email delivery failed.");
}

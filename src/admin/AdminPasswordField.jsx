import { useId, useState } from "react";

export default function AdminPasswordField({ label = "Password", ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return <div className="admin-field">
    <label htmlFor={id}><span>{label}</span></label>
    <div className="admin-password-field">
      <input autoComplete="current-password" {...props} id={id} type={visible ? "text" : "password"} />
      <button type="button" className="admin-secondary" aria-controls={id}
        onClick={() => setVisible(current => !current)}>
        {visible ? "Hide password" : "Show password"}
      </button>
    </div>
  </div>;
}

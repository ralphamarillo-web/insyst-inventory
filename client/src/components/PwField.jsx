import { useState } from "react";
import { MAX } from "../utils";

export default function PwField({ id, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false);

  return (
    <div className="field">
      <input className="pill" id={id} type={show ? "text" : "password"} maxLength={MAX.password} autoComplete={autoComplete} value={value} onChange={onChange} />
      <button type="button" onClick={() => setShow(!show)}>{show ? "Hide" : "Show"}</button>
    </div>
  );
}
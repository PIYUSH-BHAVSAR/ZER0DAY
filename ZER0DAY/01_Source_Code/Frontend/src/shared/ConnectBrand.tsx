import logo from "../features/citizen/pwa/civic.png";
import "./connect.css";
export function ConnectBrand() {
  return (
    <span className="nc-brand">
      <img src={logo} width="40" height="40" alt="" />
      <span>
        Nanded <strong>Citizen Connect</strong>
      </span>
    </span>
  );
}

import { IllustratedInvitation, type IllustratedProps } from "../illustrated-invitation";
import styles from "./opera.module.css";

export function OperaInvitation(props:IllustratedProps) {
  return <IllustratedInvitation {...props} s={styles} edition="opera"/>;
}

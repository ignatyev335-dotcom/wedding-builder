import { IllustratedInvitation, type IllustratedProps } from "../illustrated-invitation";
import styles from "./amalfi.module.css";

export function AmalfiInvitation(props:IllustratedProps) {
  return <IllustratedInvitation {...props} s={styles} edition="amalfi"/>;
}

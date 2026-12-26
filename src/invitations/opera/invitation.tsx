import { IllustratedInvitation, type IllustratedProps } from "../illustrated-invitation";
import styles from "./opera.module.css";

export function OperaInvitation(props:IllustratedProps) {
  const s = props.invitation.colorPhotos ? {...styles, page:styles.page+" "+styles.color} : styles;
  return <IllustratedInvitation {...props} s={s} edition="opera"/>;
}

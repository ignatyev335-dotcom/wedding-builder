"use client";

import { useEffect } from "react";

// A same-site navigation sends the Strict cookie after the cross-site OAuth redirect.
export default function ContinueAdminLogin() {
  useEffect(() => { window.location.replace("/admin?error=session"); }, []);
  return <main><a href="/admin">Перейти в панель управления</a></main>;
}

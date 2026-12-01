'use client';

import { signOut, useSession } from "next-auth/react";
import styles from "./SignOutButton.module.css";

export default function SignOutButton() {
    const { data: session } = useSession();

    if (!session?.user) return null;

    return (
        <button onClick={() => signOut({ callbackUrl: "/login" })} className={styles.signOutBtn}>
            <span className={styles.userEmail}>{session.user.email}</span>
            <span className={styles.signOutText}>🚪 Выйти</span>
        </button>
    );
}

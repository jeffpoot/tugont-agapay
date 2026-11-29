"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { createClient } from "@/lib/supabase/client";
import "@/app/style/session-timeout.css";

// Set to false after testing to restore normal timeout durations.
const TEST_MODE = true;
const WARNING_MS = TEST_MODE ? 10_000 : 60_000;
const LIMITS = {
    barangay_official: TEST_MODE ? 60_000 : 15 * 60_000,
    super_admin: TEST_MODE ? 30_000 : 10 * 60_000
};

export default function SessionTimeout({ role }) {
    const limit = LIMITS[role];
    const [remaining, setRemaining] = useState(null);
    const [loggingOut, setLoggingOut] = useState(false);
    const [error, setError] = useState("");
    const actions = useRef(null);

    useEffect(() => {
        if (!limit) return;
        const supabase = createClient();
        let active = true;
        let key = null;
        let last = Date.now();
        let warned = false;
        let expired = false;
        let busy = false;
        let timer;
        let lastWrite = 0;
        const events = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"];

        function read() {
            try {
                const value = Number(localStorage.getItem(key));
                if (Number.isFinite(value) && value > 0 && value <= Date.now()) {
                    last = Math.max(last, value);
                }
            } catch { /* Current tab still has an in-memory timer. */ }
        }

        function write() {
            try { localStorage.setItem(key, String(last)); } catch {}
        }

        async function logout() {
            if (!active || busy) return;
            expired = true;
            warned = true;
            busy = true;
            setRemaining(0);
            setLoggingOut(true);
            setError("");
            try {
                const { error } = await supabase.auth.signOut({ scope: "local" });
                if (error) throw error;
                window.location.replace("/login");
            } catch {
                if (active) {
                    setError("Unable to sign out. Please reconnect and select Log Out to retry.");
                    setLoggingOut(false);
                }
            } finally { busy = false; }
        }

        function tick() {
            if (!active || expired || !key) return;
            read();
            const left = limit - (Date.now() - last);
            if (left <= 0) { void logout(); return; }
            warned = left <= WARNING_MS;
            setRemaining(warned ? Math.ceil(left / 1000) : null);
        }

        function activity() {
            if (!active || expired || !key) return;
            read();
            const now = Date.now();
            const left = limit - (now - last);
            if (left <= WARNING_MS) { tick(); return; }
            // Throttle storage writes, not the in-memory activity timestamp.
            last = now;
            if (now - lastWrite >= 1000) { write(); lastWrite = now; }
            if (warned) tick();
        }

        function stay() {
            if (!active || expired || busy || !key) return;
            read();
            if (Date.now() - last >= limit) { void logout(); return; }
            last = Date.now();
            write();
            tick();
        }

        function storageChanged(event) {
            if (event.key === key) tick();
        }

        function onVisible() { tick(); }

        async function initialize() {
            const { data, error } = await supabase.auth.getClaims();
            if (!active) return;
            if (error || !data?.claims?.session_id || !data?.claims?.sub) {
                await logout();
                return;
            }
            key = `tugon-idle:${data.claims.sub}:${data.claims.session_id}`;
            // Restore the actual last activity, including after a page reload.
            try {
                const saved = Number(localStorage.getItem(key));
                if (Number.isFinite(saved) && saved > 0 && saved <= Date.now()) last = saved;
                else write();
            } catch {}
            actions.current = { stay, logout };
            events.forEach(event => window.addEventListener(event, activity, { passive: true, capture: true }));
            window.addEventListener("storage", storageChanged);
            window.addEventListener("focus", onVisible);
            document.addEventListener("visibilitychange", onVisible);
            timer = window.setInterval(tick, 1000);
            tick();
        }

        actions.current = { stay, logout };
        void initialize().catch(() => { if (active) void logout(); });
        return () => {
            active = false;
            window.clearInterval(timer);
            events.forEach(event => window.removeEventListener(event, activity, true));
            window.removeEventListener("storage", storageChanged);
            window.removeEventListener("focus", onVisible);
            document.removeEventListener("visibilitychange", onVisible);
            actions.current = null;
        };
    }, [limit]);

    if (!limit || remaining === null || typeof document === "undefined") return null;

    return createPortal(
        <div className="SessionTimeout-overlay">
            <section className="SessionTimeout-modal" role="alertdialog" aria-modal="true" aria-labelledby="idle-title" aria-describedby="idle-description">
                <div className="SessionTimeout-icon" aria-hidden="true">◷</div>
                <h2 id="idle-title">{remaining === 0 ? "Session Expired" : "Session Expiring"}</h2>
                <p id="idle-description">{remaining === 0 ? "Your inactivity limit has been reached." : "You have been inactive for a while. For your security, you will be logged out in:"}</p>
                <div className="SessionTimeout-countdown" aria-label={`${remaining} seconds remaining`}>{String(Math.floor(remaining / 60)).padStart(2, "0")}:{String(remaining % 60).padStart(2, "0")}</div>
                {error && <p className="SessionTimeout-error" role="alert">{error}</p>}
                <div className="SessionTimeout-actions">
                    <button type="button" disabled={loggingOut} onClick={() => actions.current?.logout()}>{loggingOut ? "Logging out..." : "Log Out"}</button>
                    {remaining > 0 && <button type="button" autoFocus onClick={() => actions.current?.stay()}>Stay Logged In</button>}
                </div>
            </section>
        </div>, document.body
    );
}
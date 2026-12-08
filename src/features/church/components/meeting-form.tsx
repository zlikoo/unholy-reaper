"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { buttonClasses } from "@/components/ui/button";
import { ActionForm, Field, Input, Textarea, useFormContext } from "@/components/ui/form";
import type { ActionState } from "@/lib/action-state";

type Values = { title: string; date: string; location: string; minutes: string };

/**
 * Church anlegen oder bearbeiten. Beim Bearbeiten (`meetingId`) ist es ein Schreibmodus fürs Mitschreiben
 * während der Church: großes Protokollfeld, Speichern ohne die Seite zu verlassen (auch Strg+S), Anzeige
 * ungespeicherter Änderungen und ein Entwurf im Browser, falls die Seite versehentlich geschlossen wird.
 */
export function MeetingForm({
  action,
  values,
  meetingId,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  /** Startwerte; `date` im Format von <input type="datetime-local"> */
  values: Values;
  /** Gesetzt beim Bearbeiten: Speichern bleibt auf der Seite */
  meetingId?: string;
  submitLabel: string;
}) {
  return (
    <ActionForm action={action} className="space-y-4">
      <MeetingFields values={values} meetingId={meetingId} submitLabel={submitLabel} />
    </ActionForm>
  );
}

const draftKey = (meetingId: string) => `church-draft:${meetingId}`;
/** `submitted`: dieser Stand wurde schon abgeschickt, ist also kein verlorener Entwurf. */
type Draft = { text: string; at: number; submitted?: boolean };

function readDraft(meetingId: string | undefined): string | null {
  if (!meetingId) return null;
  try {
    return window.localStorage.getItem(draftKey(meetingId));
  } catch {
    return null;
  }
}

function writeDraft(meetingId: string, draft: Draft | null) {
  try {
    if (draft) window.localStorage.setItem(draftKey(meetingId), JSON.stringify(draft));
    else window.localStorage.removeItem(draftKey(meetingId));
  } catch {
    // Speicher voll oder gesperrt: dann eben ohne Entwurf.
  }
}

function parseDraft(raw: string | null): Draft | null {
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw) as Draft;
    return typeof draft.text === "string" && typeof draft.at === "number" ? draft : null;
  } catch {
    return null;
  }
}

const noSubscription = () => () => {};

/** Text einfügen, so dass Strg+Z ihn wieder rückgängig machen kann. */
function insertText(textarea: HTMLTextAreaElement, text: string) {
  const ok = text === "" ? document.execCommand("delete") : document.execCommand("insertText", false, text);
  if (!ok) {
    textarea.setRangeText(text, textarea.selectionStart, textarea.selectionEnd, "end");
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

/**
 * Enter in einer Zeile mit „- “ beginnt den nächsten Punkt. Enter auf einem leeren Punkt („- “) beendet
 * die Liste (der Strich verschwindet). Ein einzelner „-“ ohne Leerzeichen bleibt als Platzhalter stehen.
 * Gibt true zurück, wenn die Taste behandelt wurde.
 */
function continueList(textarea: HTMLTextAreaElement) {
  const { value, selectionStart: pos, selectionEnd } = textarea;
  if (pos !== selectionEnd) return false;
  const lineStart = value.lastIndexOf("\n", pos - 1) + 1;
  const nextBreak = value.indexOf("\n", pos);
  const lineEnd = nextBreak === -1 ? value.length : nextBreak;
  const match = /^(\s*)- (.*)$/.exec(value.slice(lineStart, pos));
  if (!match) return false;
  const [, indent, content] = match;
  if (content.trim() === "" && value.slice(pos, lineEnd).trim() === "") {
    textarea.setSelectionRange(lineStart, lineEnd);
    insertText(textarea, "");
    return true;
  }
  insertText(textarea, `\n${indent}- `);
  return true;
}

const timeFormat = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" });

function MeetingFields({ values, meetingId, submitLabel }: { values: Values; meetingId?: string; submitLabel: string }) {
  const live = Boolean(meetingId);
  // Gespeicherte Texte können noch \r\n enthalten, das Eingabefeld liefert immer \n.
  const initialMinutes = values.minutes.replace(/\r\n?/g, "\n");
  const { state, pending } = useFormContext();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [text, setText] = useState(initialMinutes);
  const [metaDirty, setMetaDirty] = useState(false);
  const [submitted, setSubmitted] = useState(initialMinutes);
  const [savedText, setSavedText] = useState(initialMinutes);
  const [seenAt, setSeenAt] = useState(state.at);
  const [draftDismissed, setDraftDismissed] = useState(false);

  // Nach jedem erfolgreichen Speichern gilt der abgeschickte Stand als gespeichert.
  if (state.at !== seenAt) {
    setSeenAt(state.at);
    if (state.status === "success") {
      setSavedText(submitted);
      setMetaDirty(false);
    }
  }
  const dirty = live && (text !== savedText || metaDirty);

  // Entwurf aus dem Browser nur anbieten, solange noch nichts getippt wurde.
  const draft = parseDraft(useSyncExternalStore(noSubscription, () => readDraft(meetingId), () => null));
  const offerDraft =
    live && !draftDismissed && draft !== null && !draft.submitted && draft.text !== initialMinutes && text === initialMinutes;

  // Abgeschickten Stand merken (auch bei Strg+S, das keinen Klick auslöst).
  useEffect(() => {
    const form = textareaRef.current?.form;
    if (!meetingId || !form) return;
    const onSubmit = () => {
      const value = textareaRef.current?.value ?? "";
      if (draftTimer.current) clearTimeout(draftTimer.current);
      writeDraft(meetingId, { text: value, at: Date.now(), submitted: true });
      setSubmitted(value);
    };
    form.addEventListener("submit", onSubmit);
    return () => form.removeEventListener("submit", onSubmit);
  }, [meetingId]);

  // Nach dem Speichern: Entwurf aufräumen, solange seitdem nichts Neues getippt wurde.
  // Schlug das Speichern fehl, gilt der Entwurf wieder als ungespeichert.
  useEffect(() => {
    if (!meetingId) return;
    const stored = parseDraft(readDraft(meetingId));
    if (state.status === "success" && stored?.text === savedText) writeDraft(meetingId, null);
    if (state.status === "error" && stored?.submitted) writeDraft(meetingId, { ...stored, submitted: false });
  }, [meetingId, state.status, state.at, savedText]);

  // Strg+S / Cmd+S speichert, ohne die Seite zu verlassen.
  useEffect(() => {
    if (!live) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === "s") {
        event.preventDefault();
        const button = saveRef.current;
        if (button && !button.disabled) button.form?.requestSubmit(button);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live]);

  // Warnung beim Schließen des Tabs mit ungespeicherten Änderungen.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty]);

  useEffect(() => () => {
    if (draftTimer.current) clearTimeout(draftTimer.current);
  }, []);

  function onMinutesInput(value: string) {
    setText(value);
    if (!meetingId) return;
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(() => writeDraft(meetingId, { text: value, at: Date.now() }), 400);
  }

  function onMinutesKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey || event.nativeEvent.isComposing) return;
    if (continueList(event.currentTarget)) event.preventDefault();
  }

  function restoreDraft() {
    const textarea = textareaRef.current;
    if (!textarea || !draft) return;
    textarea.focus();
    textarea.select();
    insertText(textarea, draft.text);
    setText(textarea.value);
  }

  function dismissDraft() {
    if (meetingId) writeDraft(meetingId, null);
    setDraftDismissed(true);
  }

  const markMeta = live ? () => setMetaDirty(true) : undefined;

  let status: { text: string; tone: string } | null = null;
  if (pending) status = { text: "Speichert …", tone: "text-ash" };
  else if (state.status === "error") status = { text: `Nicht gespeichert: ${state.message ?? "Fehler"}`, tone: "text-red-300" };
  else if (dirty) status = { text: "Ungespeicherte Änderungen", tone: "text-amber-200" };
  else if (state.status === "success" && state.at) status = { text: `Gespeichert um ${timeFormat.format(state.at)} Uhr`, tone: "text-emerald-300" };

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field name="title" label="Titel">
          <Input name="title" defaultValue={values.title} maxLength={80} required onInput={markMeta} />
        </Field>
        <Field name="date" label="Datum und Uhrzeit">
          <Input name="date" type="datetime-local" defaultValue={values.date} required onInput={markMeta} />
        </Field>
        <Field name="location" label="Ort (optional)">
          <Input name="location" defaultValue={values.location} maxLength={120} placeholder="z. B. Clubhaus Sandy Shores" onInput={markMeta} />
        </Field>
      </div>

      {offerDraft && (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-100" data-testid="minutes-draft">
          <span className="min-w-0 flex-1">
            Im Browser liegt ein nicht gespeicherter Entwurf vom {timeFormat.format(draft.at)} Uhr.
          </span>
          <button type="button" onClick={restoreDraft} className={buttonClasses("secondary", "sm")}>
            Entwurf übernehmen
          </button>
          <button type="button" onClick={dismissDraft} className={buttonClasses("ghost", "sm")}>
            Verwerfen
          </button>
        </div>
      )}

      <Field
        name="minutes"
        label="Protokoll (optional)"
        hint={
          <>
            Listen mit „- “ oder „1. “ am Zeilenanfang, **fett** mit zwei Sternchen. Enter nach einem „- “-Punkt beginnt den nächsten Punkt, Enter auf einem leeren Punkt beendet die Liste.
            {live && " Strg+S speichert, ohne die Seite zu verlassen."} Beschlüsse mit Abstimmung trägst du danach einzeln ein.
          </>
        }
      >
        <Textarea
          ref={textareaRef}
          name="minutes"
          defaultValue={initialMinutes}
          maxLength={20000}
          rows={live ? undefined : 16}
          spellCheck
          onInput={(event) => onMinutesInput(event.currentTarget.value)}
          onKeyDown={onMinutesKeyDown}
          className={live ? "h-[calc(100dvh-29rem)] min-h-80 resize-y text-[15px] leading-relaxed" : "min-h-64 resize-y text-[15px] leading-relaxed"}
        />
      </Field>

      <div className="sticky bottom-0 z-10 -mx-4 -mb-4 flex flex-wrap items-center gap-3 rounded-b-lg border-t border-line bg-panel/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5">
        {live ? (
          <>
            <button ref={saveRef} type="submit" name="after" value="stay" disabled={pending} className={buttonClasses("primary")}>
              Speichern
              <kbd className="hidden rounded border border-white/25 px-1 font-sans text-[11px] text-white/80 sm:inline">Strg+S</kbd>
            </button>
            <button type="submit" name="after" value="close" disabled={pending} className={buttonClasses("secondary")}>
              Speichern und schließen
            </button>
          </>
        ) : (
          <button type="submit" disabled={pending} className={buttonClasses("primary")}>
            {pending ? "Speichert …" : submitLabel}
          </button>
        )}
        {status && (
          <span className={`ml-auto text-sm ${status.tone}`} role="status" data-testid="minutes-status">
            {status.text}
          </span>
        )}
      </div>
    </>
  );
}

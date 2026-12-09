"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { ApiResume } from "@/lib/api-client";
import { idleState, type FormState } from "@/lib/form-state";
import { saveResumeAction } from "../actions";
import { CompatPanel } from "./compat-panel";
import { ResumeEditor, toContent, toEditable, type Editable } from "./resume-editor";
import { ResumePreview } from "./resume-preview";

type Tab = "preview" | "edit";

export function ResumeWorkspace({ resume }: { resume: ApiResume }) {
  const [tab, setTab] = useState<Tab>("preview");
  const [editable, setEditable] = useState<Editable>(() => toEditable(resume.content));
  const [result, setResult] = useState<FormState>(idleState);
  const [pending, startTransition] = useTransition();

  const savedSnapshot = useRef(JSON.stringify(toEditable(resume.content)));
  const current = JSON.stringify(editable);
  const dirty = current !== savedSnapshot.current;

  // Avisa ao tentar fechar a aba com alterações não salvas.
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  const previewContent = useMemo(() => toContent(editable), [editable]);

  function save() {
    const snapshot = current;
    startTransition(async () => {
      const response = await saveResumeAction(resume.id, toContent(editable));
      setResult(response);
      if (response.status === "success") savedSnapshot.current = snapshot;
    });
  }

  const tabClass = (active: boolean) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
      active ? "bg-ink text-white" : "border border-line bg-white hover:border-ink"
    }`;

  return (
    <div className="space-y-6">
      <CompatPanel compat={resume.compat} />

      <div className="sticky top-14 z-20 -mx-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-paper/95 px-2 py-2 backdrop-blur lg:top-0">
        <div role="tablist" aria-label="Modo de visualização" className="flex gap-2">
          <button type="button" role="tab" aria-selected={tab === "preview"} className={tabClass(tab === "preview")} onClick={() => setTab("preview")}>Prévia</button>
          <button type="button" role="tab" aria-selected={tab === "edit"} className={tabClass(tab === "edit")} onClick={() => setTab("edit")}>Editar</button>
        </div>
        <div className="flex items-center gap-3">
          <span role="status" className="text-xs">
            {result.status === "error" ? (
              <span className="text-danger">{result.message}</span>
            ) : dirty ? (
              <span className="text-muted">Alterações não salvas</span>
            ) : result.status === "success" ? (
              <span className="text-pass">Salvo</span>
            ) : null}
          </span>
          <button
            type="button"
            onClick={save}
            disabled={pending || !dirty}
            className="rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cobalt-dark disabled:opacity-50"
          >
            {pending ? "Salvando..." : "Salvar alterações"}
          </button>
        </div>
      </div>

      {tab === "preview" ? (
        <ResumePreview content={previewContent} language={resume.language} />
      ) : (
        <ResumeEditor value={editable} onChange={setEditable} errors={result.status === "error" ? (result.fieldErrors ?? {}) : {}} />
      )}
    </div>
  );
}

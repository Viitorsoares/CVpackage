"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { ApiResume } from "@/lib/api-client";
import { idleState, type FormState } from "@/lib/form-state";
import { saveResumeAction } from "../actions";
import { CompatPanel } from "./compat-panel";
import { ResumeEditor, toContent, toEditable, type Editable } from "./resume-editor";
import { ResumePreview } from "./resume-preview";

type Tab = "preview" | "edit";

/** Baixa a última versão SALVA; com edições pendentes, pede para salvar antes. */
function DownloadButtons({ resumeId, disabled }: { resumeId: string; disabled: boolean }) {
  const formats = [
    { format: "pdf", label: "Baixar PDF" },
    { format: "docx", label: "Baixar DOCX" },
  ] as const;
  const base = "rounded-lg border px-3 py-2 text-center text-sm font-medium transition-colors";
  // Celular: os dois dividem a largura; a partir de sm, lado a lado no tamanho natural.
  const wrapper = "grid grid-cols-2 gap-2 sm:flex sm:items-center";

  if (disabled) {
    return (
      <div className={wrapper} title="Salve as alterações antes de baixar">
        {formats.map((item) => (
          <span key={item.format} aria-disabled="true" className={`${base} cursor-not-allowed border-line bg-white opacity-50`}>
            {item.label}
          </span>
        ))}
        <span className="sr-only">Salve as alterações antes de baixar.</span>
      </div>
    );
  }

  return (
    <div className={wrapper}>
      {formats.map((item) => (
        <a
          key={item.format}
          href={`/resumes/${resumeId}/download?format=${item.format}`}
          download
          className={`${base} border-ink bg-white hover:bg-ink hover:text-white`}
        >
          {item.label}
        </a>
      ))}
    </div>
  );
}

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

  const status =
    result.status === "error" ? (
      <span className="text-danger">{result.message}</span>
    ) : dirty ? (
      <span className="text-muted">{resume.unlocked ? "Salve as alterações antes de baixar" : "Alterações não salvas"}</span>
    ) : result.status === "success" ? (
      <span className="text-pass">Salvo</span>
    ) : null;

  // Um só botão; no celular o texto encurta para caber na linha das abas.
  const saveButton = (
    <button
      type="button"
      onClick={save}
      disabled={pending || !dirty}
      className="shrink-0 rounded-lg bg-cobalt px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-cobalt-dark disabled:opacity-50"
    >
      {pending ? "Salvando..." : (
        <>
          Salvar<span className="hidden sm:inline"> alterações</span>
        </>
      )}
    </button>
  );

  return (
    <div className="space-y-6">
      <CompatPanel resumeId={resume.id} requirementsCount={resume.requirements.length} aiReview={resume.aiReview} dirty={dirty} />

      {/* Linha 1: [Prévia][Editar] ... [Salvar] no canto direito. Linha 2: baixar e aviso. */}
      <div className="sticky top-14 z-20 -mx-2 space-y-2 rounded-xl border border-line bg-paper/95 px-2 py-2 backdrop-blur lg:top-0">
        <div className="flex items-center gap-2">
          <div role="tablist" aria-label="Modo de visualização" className="flex gap-2">
            <button type="button" role="tab" aria-selected={tab === "preview"} className={tabClass(tab === "preview")} onClick={() => setTab("preview")}>Prévia</button>
            <button type="button" role="tab" aria-selected={tab === "edit"} className={tabClass(tab === "edit")} onClick={() => setTab("edit")}>Editar</button>
          </div>
          <div className="ml-auto">{saveButton}</div>
        </div>
        {(resume.unlocked || status) && (
          <div className="space-y-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3 sm:space-y-0">
            {resume.unlocked && <DownloadButtons resumeId={resume.id} disabled={dirty} />}
            {status && <p role="status" className="text-xs">{status}</p>}
          </div>
        )}
      </div>

      {tab === "preview" ? (
        <ResumePreview content={previewContent} language={resume.language} watermark={!resume.unlocked} />
      ) : (
        <ResumeEditor value={editable} onChange={setEditable} errors={result.status === "error" ? (result.fieldErrors ?? {}) : {}} />
      )}
    </div>
  );
}

"use client";

import { useActionState } from "react";
import { idleState } from "@/lib/form-state";
import type { ApiProfile } from "@/lib/api-client";
import { saveProfileAction } from "../actions";
import { Card, Field, FormMessage, SubmitButton } from "@/components/form-ui";

export function PersonalForm({ profile }: { profile: ApiProfile }) {
  const [state, action] = useActionState(saveProfileAction, idleState);

  return (
    <Card title="Dados pessoais" description="Aparecem no topo dos seus currículos.">
      <form action={action} className="space-y-4">
        <Field label="Título profissional" name="headline" state={state} defaultValue={profile.headline ?? ""} placeholder="Ex.: Desenvolvedor Full Stack" maxLength={120} />
        <Field label="Resumo" name="summary" state={state} defaultValue={profile.summary ?? ""} multiline rows={5} maxLength={2000} hint="Duas a quatro frases sobre sua trajetória e o que você busca." />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Telefone" name="phone" type="tel" state={state} defaultValue={profile.phone ?? ""} maxLength={30} />
          <Field label="Localização" name="location" state={state} defaultValue={profile.location ?? ""} placeholder="Cidade, UF" maxLength={120} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="LinkedIn" name="linkedinUrl" type="url" state={state} defaultValue={profile.linkedinUrl ?? ""} placeholder="https://linkedin.com/in/..." />
          <Field label="GitHub" name="githubUrl" type="url" state={state} defaultValue={profile.githubUrl ?? ""} placeholder="https://github.com/..." />
        </div>
        <Field label="Site ou portfólio" name="websiteUrl" type="url" state={state} defaultValue={profile.websiteUrl ?? ""} placeholder="https://" />
        <div className="flex items-center gap-4">
          <SubmitButton>Salvar alterações</SubmitButton>
          <FormMessage state={state} successText="Alterações salvas." />
        </div>
      </form>
    </Card>
  );
}

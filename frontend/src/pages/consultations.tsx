import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, MessageCircle, Stethoscope } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StateCard } from "@/components/ui/state-card";
import { Textarea } from "@/components/ui/textarea";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/stores/auth";
import type { Consultation } from "@/types/community";

const STATUSES = ["pending", "accepted", "rejected", "completed"] as const;

function ConsultationItem({ item, expert }: { item: Consultation; expert: boolean }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState(item.status);
  const [response, setResponse] = useState(item.expert_response ?? "");
  const updateMutation = useMutation({
    mutationFn: () =>
      api.updateConsultation(item.id, {
        status,
        expert_response: response,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["consultations"] });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{item.subject}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="whitespace-pre-wrap text-sm text-muted-foreground">
          {item.description}
        </p>
        <p className="text-sm">
          {t("consultations.status")}:{" "}
          <strong>
            {t(`consultations.statuses.${item.status}`, {
              defaultValue: item.status,
            })}
          </strong>
        </p>
        {expert ? (
          <form
            className="space-y-3"
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              updateMutation.mutate();
            }}
          >
            <div className="space-y-2">
              <Label htmlFor={`consultation-status-${item.id}`}>
                {t("consultations.status")}
              </Label>
              <select
                id={`consultation-status-${item.id}`}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {t(`consultations.statuses.${value}`)}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor={`consultation-response-${item.id}`}>
                {t("consultations.response")}
              </Label>
              <Textarea
                id={`consultation-response-${item.id}`}
                value={response}
                onChange={(event) => setResponse(event.target.value)}
                placeholder={t("consultations.responsePlaceholder")}
              />
            </div>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending
                ? t("common.loading")
                : t("consultations.saveResponse")}
            </Button>
            {updateMutation.isError && (
              <p className="text-sm text-destructive" role="alert">
                {t("consultations.updateError")}: {errorMessage(updateMutation.error)}
              </p>
            )}
          </form>
        ) : item.expert_response ? (
          <div className="rounded-lg bg-muted/50 p-3">
            <h3 className="text-sm font-semibold">{t("consultations.response")}</h3>
            <p className="mt-1 whitespace-pre-wrap text-sm">{item.expert_response}</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

export function ConsultationsPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const user = useAuth((state) => state.user);
  const [expertId, setExpertId] = useState("");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const farmer = user?.role === "farmer";
  const expert = user?.role === "expert";

  const expertsQuery = useQuery({
    queryKey: ["experts"],
    queryFn: api.listExperts,
    enabled: farmer,
  });
  const consultationsQuery = useQuery({
    queryKey: ["consultations"],
    queryFn: api.listConsultations,
    enabled: farmer || expert,
  });
  const requestMutation = useMutation({
    mutationFn: () =>
      api.requestConsultation({
        expert_id: Number(expertId),
        subject: subject.trim(),
        description: description.trim(),
      }),
    onSuccess: async () => {
      setSubject("");
      setDescription("");
      await queryClient.invalidateQueries({ queryKey: ["consultations"] });
    },
  });

  if (!farmer && !expert) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <StateCard icon={Stethoscope} title={t("consultations.roleRequired")} />
      </div>
    );
  }

  const consultations = consultationsQuery.data ?? [];
  const experts = expertsQuery.data ?? [];

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
          <Stethoscope className="size-7 text-primary" />
          {t("consultations.title")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t("consultations.subtitle")}
        </p>
      </header>

      {farmer && (
        <Card>
          <CardHeader>
            <CardTitle>{t("consultations.requestTitle")}</CardTitle>
          </CardHeader>
          <CardContent>
            {expertsQuery.isError ? (
              <StateCard
                icon={AlertCircle}
                title={t("consultations.expertsError")}
                body={errorMessage(expertsQuery.error)}
              >
                <Button variant="outline" onClick={() => void expertsQuery.refetch()}>
                  {t("consultations.retry")}
                </Button>
              </StateCard>
            ) : expertsQuery.isPending ? (
              <p role="status">{t("consultations.expertsLoading")}</p>
            ) : experts.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("consultations.emptyBody")}</p>
            ) : (
              <form
                className="space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  requestMutation.mutate();
                }}
              >
                <div className="space-y-2">
                  <Label htmlFor="consultation-expert">{t("consultations.expert")}</Label>
                  <select
                    id="consultation-expert"
                    required
                    value={expertId}
                    onChange={(event) => setExpertId(event.target.value)}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  >
                    <option value="">{t("consultations.expertPlaceholder")}</option>
                    {experts.map((item) => (
                      <option key={item.user_id} value={item.user_id}>
                        {item.name} — {item.specialization ?? t("consultations.title")}
                        {item.verified
                          ? ` · ${t("consultations.verifiedExpert")}`
                          : ` · ${t("consultations.unverifiedExpert")}`}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="consultation-subject">{t("consultations.subject")}</Label>
                  <Input
                    id="consultation-subject"
                    required
                    minLength={3}
                    maxLength={200}
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    placeholder={t("consultations.subjectPlaceholder")}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="consultation-description">{t("consultations.description")}</Label>
                  <Textarea
                    id="consultation-description"
                    required
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder={t("consultations.descriptionPlaceholder")}
                  />
                </div>
                <Button type="submit" disabled={requestMutation.isPending}>
                  <MessageCircle className="mr-2 size-4" />
                  {requestMutation.isPending
                    ? t("common.loading")
                    : t("consultations.sendRequest")}
                </Button>
                {requestMutation.isError && (
                  <p className="text-sm text-destructive" role="alert">
                    {t("consultations.submitError")}: {errorMessage(requestMutation.error)}
                  </p>
                )}
              </form>
            )}
          </CardContent>
        </Card>
      )}

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">
          {expert ? t("consultations.assignedTitle") : t("consultations.myRequestsTitle")}
        </h2>
        {consultationsQuery.isPending ? (
          <p role="status">{t("consultations.loading")}</p>
        ) : consultationsQuery.isError ? (
          <StateCard
            icon={AlertCircle}
            title={t("consultations.loadError")}
            body={errorMessage(consultationsQuery.error)}
          >
            <Button variant="outline" onClick={() => void consultationsQuery.refetch()}>
              {t("consultations.retry")}
            </Button>
          </StateCard>
        ) : consultations.length === 0 ? (
          <StateCard
            icon={MessageCircle}
            title={t("consultations.emptyTitle")}
            body={t("consultations.emptyBody")}
          />
        ) : (
          consultations.map((item) => (
            <ConsultationItem key={item.id} item={item} expert={expert} />
          ))
        )}
      </section>
    </main>
  );
}

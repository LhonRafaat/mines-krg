import type { Metadata } from "next";
import { ClearanceExplorer } from "@/components/clearance/ClearanceExplorer";
import { Cite } from "@/components/ui/Cite";
import { DiscrepancyNote } from "@/components/ui/Discrepancy";
import { PageHeader, Section } from "@/components/ui/PageHeader";
import { StatTile } from "@/components/ui/StatTile";
import { getClearance, getDeviceModels, getHazardCatalogue, getObservation, getSources } from "@/lib/data";
import { fmtInt, fmtKm2, fmtObservation } from "@/lib/format";

export const metadata: Metadata = {
  title: "Clearance",
  description: "Mine clearance and land release in the Kurdistan Region of Iraq: area cleared, devices destroyed, organisations and land handed back — with reporting periods and sources.",
};

export default function ClearancePage() {
  const clearance = getClearance();
  const sources = Object.fromEntries(getSources().map((s) => [s.id, s.short]));
  const hazardNames = Object.fromEntries(getHazardCatalogue().hazards.map((h) => [h.id, h.name]));
  const o = (id: string) => getObservation(id);

  return (
    <>
      <PageHeader eyebrow="Clearance and recovery" title="From contamination to clearance">
        <p>
          How much land is being cleared, by whom, and what is found. Every figure carries its reporting period. Figures for different years
          and from different organisations are shown side by side — not added together — unless the source does so.
        </p>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <ClearanceExplorer clearance={clearance} models={getDeviceModels()} sources={sources} hazardNames={hazardNames} />
      </div>

      <Section eyebrow="Beyond the progress reports" title="Dangerous-area tasks in 2025" intro={<p>Besides minefield clearance, IKMAA teams remove scattered explosive items from &lsquo;dangerous areas&rsquo; such as former positions and battle areas. These are reported in a separate table.</p>}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Dangerous areas removed" value={fmtKm2(o("kri-da-removed-2025").value)} period="2025 · 10 areas" confidence="HIGH" cite={<Cite id="iraq-art7-2026" locator="Table 13" />} />
          <StatTile label="UXO destroyed" value={fmtInt(o("kri-uxo-destroyed-da-2025").value)} period="2025 · dangerous-area tasks" confidence="HIGH" cite={<Cite id="iraq-art7-2026" locator="Table 14" />} />
          <StatTile label="AP mines destroyed" value={fmtInt(o("kri-ap-destroyed-da-2025").value)} period="2025 · dangerous-area tasks" confidence="HIGH" cite={<Cite id="iraq-art7-2026" locator="Table 14" />} />
          <StatTile label="Improvised devices destroyed" value={fmtInt(o("kri-ied-destroyed-da-2025").value)} period="2025 · dangerous-area tasks" confidence="HIGH" cite={<Cite id="iraq-art7-2026" locator="Table 14" />} note={<>Plus {fmtInt(o("kri-at-destroyed-da-2025").value)} anti-tank mines.</>} />
        </div>
      </Section>

      <Section eyebrow="Where the figures disagree" title="Reporting gaps and discrepancies" intro={<p>Official totals, operator figures and officials&apos; statements do not always agree. We show each value with its source rather than choosing one.</p>}>
        <div className="grid gap-4 lg:grid-cols-2">
          <DiscrepancyNote id="dohuk-clearance-2024" />
          <DiscrepancyNote id="erbil-clearance-2025" />
          <DiscrepancyNote id="kri-cleared-cumulative" />
          <DiscrepancyNote id="ied-cleared-2025" />
        </div>
      </Section>

      <Section eyebrow="Context" title="Earlier clearance and capacity">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile label="Mines cleared by the UN programme" value={fmtObservation(o("unops-mines-cleared-1998-2002")).replace(" items", "")} period="1998–2002, three northern governorates" confidence="MEDIUM" cite={<Cite id="un-oip-landmines" />} note={<>From {fmtObservation(o("unops-area-cleared-1998-2002"))} of land.</>} />
          <StatTile label="Cleared or released, 2006 to early 2017" value={fmtObservation(o("kri-released-cumulative-2017"))} period="Cumulative, as of Feb 2017" confidence="HIGH" cite={<Cite id="ikmaa-presentation-2017" />} />
          <StatTile label="IKMAA manual demining teams" value={fmtInt(o("ikmaa-manual-teams-2024").value)} period="2024" confidence="MEDIUM" cite={<Cite id="mar-ctm-2025-iraq" locator="Table 7" />} note={<>350 deminers, plus EOD and survey teams. MAG fielded 6 teams in the KRI.</>} />
          <StatTile label="Deminers killed on duty" value={fmtInt(o("kri-deminers-killed-cumulative").value)} period="Cumulative, as stated Oct 2025" confidence="LOW" cite={<Cite id="shafaq-2025-10-28" />} note={<>And {fmtInt(o("kri-deminers-injured-cumulative").value)} injured (period not stated).</>} />
        </div>
        <p className="mt-6 max-w-3xl text-sm text-ink-2">
          Funding: IKMAA received no money from Iraq&apos;s federal budget in 2024, relying on the KRG and a small Slovenian grant for vehicle
          hire; donor funding for mine action in Iraq has fallen sharply since 2019. <Cite id="mar-ctm-2025-iraq" locator="Funding for AP mine survey and clearance" />
        </p>
      </Section>
    </>
  );
}

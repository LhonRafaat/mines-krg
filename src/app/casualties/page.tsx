import type { Metadata } from "next";
import Link from "next/link";
import { ChartFrame } from "@/components/charts/ChartFrame";
import { ColumnChart } from "@/components/charts/ColumnChart";
import { HBarChart } from "@/components/charts/HBarChart";
import { Cite } from "@/components/ui/Cite";
import { DiscrepancyNote } from "@/components/ui/Discrepancy";
import { PageHeader, Section } from "@/components/ui/PageHeader";
import { StatTile } from "@/components/ui/StatTile";
import { getCasualties, getMapUnits, getObservation } from "@/lib/data";
import { fmtInt } from "@/lib/format";
import { shortLabel } from "@/lib/labels";

export const metadata: Metadata = {
  title: "Casualties",
  description: "People killed and injured by landmines and explosive remnants of war in the Kurdistan Region of Iraq — by year, district and device, with sources and data gaps.",
};

const KILLED = "#2a78d6";
const INJURED = "#eb6834";

export default function CasualtiesPage() {
  const casualties = getCasualties();
  const years = casualties.years;
  const latest = years[years.length - 1];
  const units = getMapUnits();
  const unitRows = units
    .map((u) => ({
      id: u.map_unit_id,
      byYear: years.map((y) => casualties.by_year[y].by_map_unit[u.map_unit_id] ?? { killed: 0, injured: 0, total: 0 }),
    }))
    .map((r) => ({ ...r, total: r.byYear.reduce((s, v) => s + v.total, 0) }))
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);

  const deviceTotals: Record<string, number> = {};
  for (const y of years) for (const [k, v] of Object.entries(casualties.by_year[y].by_device_category)) deviceTotals[k] = (deviceTotals[k] ?? 0) + v;
  const deviceLabel: Record<string, string> = {
    Landmines: "Landmines",
    "Misc Explosive Devices": "Unidentified UXO, fuzes and other items",
    IED: "Improvised devices",
    Projectiles: "Mortar bombs and shells",
    "Clusters and Dispensers": "Cluster submunitions",
    "Small Arms": "Ammunition",
  };
  const allTotal = years.reduce((s, y) => s + casualties.by_year[y].total, 0);

  return (
    <>
      <PageHeader eyebrow="Human impact" title="People killed and injured">
        <p>
          Behind every hazardous area are people who cannot safely graze animals, gather herbs or farm their land. These are the casualties
          recorded by IKMAA. They are counted by district; no names, exact dates or incident locations are published here.
        </p>
      </PageHeader>

      <Section title={`Recorded casualties, ${years[0]}–${latest}`} eyebrow="Recent years">
        <div className="grid gap-4 sm:grid-cols-3">
          {[...years].reverse().map((y) => {
            const c = casualties.by_year[y];
            return (
              <StatTile
                key={y}
                label={`${y}`}
                value={fmtInt(c.total)}
                unit="people"
                period={`${c.killed} killed · ${c.injured} injured`}
                confidence="HIGH"
                cite={<Cite id={c.source_id} locator="IKMAA victims per district" />}
              />
            );
          })}
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <ChartFrame
            title="Killed and injured by year"
            subtitle="People · IKMAA area of responsibility"
            legend={[
              { label: "Killed", color: KILLED },
              { label: "Injured", color: INJURED },
            ]}
            table={
              <table className="table-atlas">
                <thead>
                  <tr>
                    <th>Year</th>
                    <th className="num">Killed</th>
                    <th className="num">Injured</th>
                    <th className="num">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {years.map((y) => (
                    <tr key={y}>
                      <td>{y}</td>
                      <td className="num">{casualties.by_year[y].killed}</td>
                      <td className="num">{casualties.by_year[y].injured}</td>
                      <td className="num">{casualties.by_year[y].total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
            source={
              <>
                Sources:{" "}
                {years.map((y) => (
                  <Cite key={y} id={casualties.by_year[y].source_id} />
                ))}
              </>
            }
          >
            <ColumnChart
              stacked
              data={years.map((y) => ({ category: String(y), values: { killed: casualties.by_year[y].killed, injured: casualties.by_year[y].injured } }))}
              series={[
                { key: "killed", label: "Killed", color: KILLED },
                { key: "injured", label: "Injured", color: INJURED },
              ]}
              format="int"
            />
          </ChartFrame>

          <ChartFrame
            title="What caused the accidents"
            subtitle={`People, ${years[0]}–${latest} combined · as recorded by IKMAA`}
            table={
              <table className="table-atlas">
                <thead>
                  <tr>
                    <th>Device category</th>
                    <th className="num">People</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(deviceTotals)
                    .sort((a, b) => b[1] - a[1])
                    .map(([k, v]) => (
                      <tr key={k}>
                        <td>{deviceLabel[k] ?? k}</td>
                        <td className="num">{v}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            }
            source={
              <>
                Sources: <Cite id="iraq-art7-2024" locator="Table 41" /> <Cite id="iraq-art7-2025" locator="Table 44" /> <Cite id="iraq-art7-2026" locator="Table 42" />
              </>
            }
          >
            <HBarChart
              data={Object.entries(deviceTotals)
                .sort((a, b) => b[1] - a[1])
                .map(([k, v]) => ({ label: deviceLabel[k] ?? k, value: v }))}
              shareOf={allTotal}
            />
            <p className="mt-4 text-xs leading-relaxed text-ink-3">
              In 2025 one entry attributes eight victims to a single unidentified item. The 2025 device table also repeats one accident
              reference; see the note below.
            </p>
          </ChartFrame>
        </div>
      </Section>

      <Section eyebrow="Where" title="Casualties by district" intro={<p>Districts where IKMAA recorded at least one person killed or injured in {years[0]}–{latest}. Shown on the map as symbols drawn inside each district — never at an incident location.</p>}>
        <div className="overflow-x-auto rounded-lg border border-rule bg-surface p-5">
          <table className="table-atlas">
            <thead>
              <tr>
                <th>District</th>
                {years.map((y) => (
                  <th key={y} className="num">
                    {y} killed / injured
                  </th>
                ))}
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {unitRows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <Link className="link" href={`/map?unit=${r.id}&casualties=1`}>
                      {shortLabel(r.id)}
                    </Link>
                  </td>
                  {r.byYear.map((v, i) => (
                    <td key={years[i]} className="num">
                      {v.total ? `${v.killed} / ${v.injured}` : "—"}
                    </td>
                  ))}
                  <td className="num font-semibold">{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section eyebrow="Who" title="Who is affected">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="prose-atlas text-ink">
            <p>
              IKMAA reports that victims are overwhelmingly men, most of them shepherds and people collecting wild herbs in contaminated
              mountain areas, and that cuts to risk-education funding left teams unable to visit many contaminated villages.{" "}
              <Cite id="iraq-art7-2026" locator="Section J-1-2" />
            </p>
            <p>
              Survivors in Erbil and Duhok often have to travel to the ICRC rehabilitation centre in Erbil because local prosthetic centres lack
              equipment, at significant cost to them. <Cite id="iraq-art7-2026" locator="Section J-1-2" />
            </p>
            <p>
              According to IKMAA&apos;s head, five of the 2025 victims were children under 14. <Cite id="rudaw-2025-12-22" /> The official
              tables do not record age.
            </p>
          </div>
          <div className="space-y-4">
            <DiscrepancyNote id="kri-victims-2025-sex" />
            <DiscrepancyNote id="kri-victims-2025" compact />
          </div>
        </div>
      </Section>

      <Section eyebrow="The long view" title="Decades of casualties" intro={<p>No complete casualty record exists. Totals reported over the years use different start dates and definitions, and the official 2017 figure was described by Iraq itself as incomplete.</p>}>
        <div className="grid gap-6 lg:grid-cols-2">
          <DiscrepancyNote id="kri-casualties-cumulative" />
          <div className="space-y-4">
            <StatTile
              label="Landmine patients, Sulaymaniyah City Hospital"
              value={fmtInt(getObservation("hospital-sulaymaniyah-1991").value)}
              period="March – 11 September 1991"
              confidence="LOW"
              cite={<Cite id="hrw-1992-hidden-death" locator="Section 7.A" />}
              note={<>397 involved amputation. One hospital&apos;s records, in the months after the Iraqi army withdrew.</>}
            />
            <StatTile
              label="Victims registered in the national database for the IKMAA region"
              value={fmtInt(getObservation("kri-imsma-victims-since-2004").value)}
              period="2004 – 2016"
              confidence="MEDIUM"
              cite={<Cite id="iraq-ext-request-2017" locator="Table 12" />}
              note={<>Compared with 12,841 victims in IKMAA&apos;s own records for the same report — an example of how incomplete central databases have been.</>}
            />
          </div>
        </div>
        <div className="mt-6">
          <DiscrepancyNote id="kri-victims-2025-device-table" compact />
        </div>
      </Section>
    </>
  );
}

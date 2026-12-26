import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ALL_CHROMOSOMES } from '../data/chromosomes';
import { gwasList, papers, qtls } from '../utils/search';

const PIE_COLORS = ['#20C878', '#4FD1C5', '#7BE6AF', '#F6AD55', '#63B3ED', '#B5E8C8'];

const tooltipStyle = {
  backgroundColor: 'var(--bg-card)',
  borderColor: 'var(--border-strong)',
  borderRadius: 12,
  color: 'var(--text-primary)',
  fontSize: 12,
};

export function ResearchInsightsPage() {
  const chrData = useMemo(() => {
    const map = new Map<string, { chr: string; qtl: number; gwas: number }>();
    for (const c of ALL_CHROMOSOMES) map.set(c, { chr: c, qtl: 0, gwas: 0 });
    for (const q of qtls) {
      const e = map.get(q.chromosome);
      if (e) e.qtl += 1;
    }
    for (const g of gwasList) {
      const e = map.get(g.chromosome);
      if (e) e.gwas += 1;
    }
    return Array.from(map.values()).filter((d) => d.qtl > 0 || d.gwas > 0);
  }, []);

  const traitDist = useMemo(() => {
    const counts = new Map<string, number>();
    for (const q of qtls) counts.set(q.trait_category, (counts.get(q.trait_category) ?? 0) + 1);
    for (const g of gwasList) counts.set(g.trait_category, (counts.get(g.trait_category) ?? 0) + 1);
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, []);

  const pubTrend = useMemo(() => {
    const counts = new Map<number, number>();
    for (const p of papers) {
      if (p.year) counts.set(p.year, (counts.get(p.year) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([year, count]) => ({ year, count }));
  }, []);

  const lodData = useMemo(
    () =>
      [...qtls]
        .sort((a, b) => (b.lod_score ?? 0) - (a.lod_score ?? 0))
        .map((q) => ({ id: q.qtl_id, lod: q.lod_score ?? 0, r2: q.r2_percent ?? 0 })),
    [],
  );

  const gwasSigData = useMemo(
    () =>
      [...gwasList]
        .sort((a, b) => (b.minus_log10_p ?? 0) - (a.minus_log10_p ?? 0))
        .map((g) => ({ id: g.gwas_id, score: g.minus_log10_p })),
    [],
  );

  const topTopics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of papers) {
      for (const t of p.topics) counts.set(t, (counts.get(t) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([topic, count]) => ({
        topic: topic.length > 26 ? `${topic.slice(0, 26)}…` : topic,
        count,
      }));
  }, []);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--accent)]">
          Dataset Analytics
        </p>
        <h1 className="mt-1 text-3xl font-extrabold sm:text-4xl">Research Insights</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-secondary)]">
          Live visualizations computed strictly from the local JSON datasets ({papers.length} papers, {qtls.length} QTLs, {gwasList.length} GWAS loci). No synthetic statistics are added.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="QTL & GWAS Records per Chromosome"
          subtitle="Chromosomes with at least one curated QTL or GWAS entry."
          countLabel={`${qtls.length} QTLs · ${gwasList.length} GWAS`}
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chrData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,230,175,0.12)" />
              <XAxis dataKey="chr" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="qtl" name="QTL Records" fill="#20C878" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gwas" name="GWAS Loci" fill="#4FD1C5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Trait Category Distribution"
          subtitle="Combined share of curated QTL and GWAS records by trait group."
          countLabel={`${qtls.length + gwasList.length} loci`}
        >
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={traitDist}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={58}
                outerRadius={95}
                paddingAngle={3}
              >
                {traitDist.map((_, idx) => (
                  <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Literature Publication Trend"
          subtitle="Count of archived papers by reported publication year."
          countLabel={`${papers.length} papers`}
        >
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={pubTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,230,175,0.12)" />
              <XAxis dataKey="year" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Line
                type="monotone"
                dataKey="count"
                name="Papers"
                stroke="#20C878"
                strokeWidth={2.5}
                dot={{ fill: '#7BE6AF', r: 3.5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Top Research Topics"
          subtitle="Most frequent OpenAlex topic tags in the Literature Archive."
          countLabel="Top 8 topics"
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={topTopics} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,230,175,0.12)" />
              <XAxis type="number" allowDecimals={false} tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <YAxis
                type="category"
                dataKey="topic"
                width={150}
                tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
              />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" name="Papers" fill="#7BE6AF" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="QTL LOD Score Distribution"
          subtitle="Statistical confidence (LOD) reported for each curated QTL."
          countLabel={`${qtls.length} QTLs`}
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={lodData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,230,175,0.12)" />
              <XAxis dataKey="id" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} angle={-28} textAnchor="end" height={54} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="lod" name="LOD Score" fill="#20C878" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="GWAS Significance (-log₁₀(p)) Distribution"
          subtitle="Strength of association across curated GWAS lead SNPs."
          countLabel={`${gwasList.length} SNPs`}
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={gwasSigData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(123,230,175,0.12)" />
              <XAxis dataKey="id" tick={{ fill: 'var(--text-muted)', fontSize: 10 }} angle={-28} textAnchor="end" height={54} />
              <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="score" name="-log₁₀(p)" fill="#4FD1C5" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  countLabel,
  children,
}: {
  title: string;
  subtitle: string;
  countLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section className="surface-card rounded-2xl p-5 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[var(--text-primary)]">{title}</h2>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">{subtitle}</p>
        </div>
        <span className="shrink-0 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent)]">
          {countLabel}
        </span>
      </div>
      {children}
    </section>
  );
}

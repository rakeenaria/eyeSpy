'use client';

import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { AppLink } from '@/components/layout/AppLink';
import { Badge } from '@/components/ui/Badge';
import { CardBody, CardHeader } from '@/components/ui/Card';
import MagicBento from '@/components/ui/MagicBento';
import { figureSource } from '@/lib/data-scope';
import { formatDateShortID, formatNumber } from '@/lib/format';
import type { IncidentListItem, RegionStat, YearFilter } from '@/types/eyespy';
import { BENTO_FLUSH_STYLE, useDashboardBentoProps } from './dashboardBentoConfig';
import styles from './HotspotTable.module.css';

interface HotspotTableProps {
  selectedYear: YearFilter;
  regions: RegionStat[];
  recentIncidents: IncidentListItem[];
}

function describeRegions(year: YearFilter): string {
  if (figureSource(year) === 'bps') {
    return 'Data BPS DIY, tidak bisa dibandingkan langsung dengan rilis Polres 2024–2025.';
  }
  return `Ringkasan kasus tiap wilayah hukum Polres${year === 'all' ? ', jumlah 2024–2025' : ''}.`;
}

export function HotspotTable({
  selectedYear,
  regions,
  recentIncidents,
}: HotspotTableProps) {
  const bentoProps = useDashboardBentoProps();
  const [tab, setTab] = useState<'regions' | 'incidents'>('regions');

  const tableContent = (
    <div className={styles.tableCard}>
      <CardHeader
        title={tab === 'regions' ? 'Rekapitulasi per Wilayah' : 'Kasus Terkini'}
        description={
          tab === 'regions'
            ? describeRegions(selectedYear)
            : 'Daftar kejadian terbaru yang terverifikasi.'
        }
        action={
          <div className={styles.tabs} role="tablist" aria-label="Pilih tabel ringkasan">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'regions'}
              className={
                tab === 'regions' ? `${styles.tabBtn} ${styles.tabBtnActive}` : styles.tabBtn
              }
              onClick={() => setTab('regions')}
            >
              Per Polres (5 Wilayah)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'incidents'}
              className={
                tab === 'incidents' ? `${styles.tabBtn} ${styles.tabBtnActive}` : styles.tabBtn
              }
              onClick={() => setTab('incidents')}
            >
              Kasus Terkini ({recentIncidents.length})
            </button>
          </div>
        }
      />
      <CardBody padding="flush">
        <div className={styles.tableWrap}>
          {tab === 'regions' ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Wilayah</th>
                  <th>Satuan Kepolisian</th>
                  <th>{selectedYear === '2026' ? 'Kasus Terdokumentasi' : 'Total Kasus Resmi'}</th>
                  <th>Perkara Selesai</th>
                  <th>Catatan &amp; Sumber Resmi</th>
                  <th className={styles.alignRight}>Arsip</th>
                </tr>
              </thead>
              <tbody>
                {regions.map((reg) => (
                  <tr key={reg.kabupaten}>
                    <td className={styles.primaryCell}>{reg.kabupaten}</td>
                    <td>{reg.polres}</td>
                    <td className={styles.count}>{formatNumber(reg.totalKasus)} kasus</td>
                    <td className={styles.count}>
                      {reg.kasusSelesai !== null ? `${formatNumber(reg.kasusSelesai)} selesai` : '—'}
                    </td>
                    <td className={styles.noteCell}>
                      {reg.catatan ?? '—'}
                      <span className={styles.subCell}>{reg.sumberResmi}</span>
                    </td>
                    <td className={styles.alignRight}>
                      <AppLink
                        href={`/laporan?year=${selectedYear}&region=${encodeURIComponent(reg.kabupaten)}`}
                        className={styles.rowLink}
                      >
                        <span>{reg.documentedCount} arsip</span>
                        <ArrowRight size={13} />
                      </AppLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Lokasi Kejadian</th>
                  <th>Kategori</th>
                  <th>Sumber Verifikasi</th>
                  <th className={styles.alignRight}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {recentIncidents.map((inc) => (
                  <tr key={inc.id}>
                    <td className="mono" style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      {formatDateShortID(inc.waktu)}
                    </td>
                    <td className={styles.primaryCell}>
                      {inc.namaTempat}
                      <span className={styles.subCell}>{inc.kabupaten}</span>
                    </td>
                    <td>
                      <Badge tone="neutral">{inc.jenisKejahatan}</Badge>
                    </td>
                    <td>{inc.sumberReferensi ?? 'Basis Data eyeSpy'}</td>
                    <td className={styles.alignRight}>
                      <AppLink href={`/laporan/${inc.id}`} className={styles.rowLink}>
                        <span>Detail</span>
                        <ArrowRight size={13} />
                      </AppLink>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </CardBody>
    </div>
  );

  return (
    <MagicBento
      {...bentoProps}
      items={[{ id: 'hotspot-table', content: tableContent }]}
      columns={1}
      tiltStrength={2}
      style={{
        ...BENTO_FLUSH_STYLE,
        gridAutoRows: 'auto',
      }}
    />
  );
}

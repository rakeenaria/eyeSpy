'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { BentoCard } from '@/components/ui/BentoBox';
import { Button } from '@/components/ui/Button';
import { CardBody, CardHeader } from '@/components/ui/Card';
import type { CrimeTypeOption } from '@/types/eyespy';
import styles from './ReportIncidentForm.module.css';

interface ReportIncidentFormProps {
  cameraId: string;
  cameraName: string;
  groupName: string;
  crimeTypes: CrimeTypeOption[];
  embedded?: boolean;
}

const FALLBACK_CRIME_TYPES: CrimeTypeOption[] = [
  { idJenis: 1, namaJenis: 'Kejahatan Jalanan' },
  { idJenis: 2, namaJenis: 'Pencurian Kendaraan Bermotor' },
  { idJenis: 3, namaJenis: 'Pencurian dengan Pemberatan' },
  { idJenis: 4, namaJenis: 'Penganiayaan' },
  { idJenis: 5, namaJenis: 'Gangguan Ketertiban Umum' },
];

export function ReportIncidentForm({
  cameraId,
  cameraName,
  groupName,
  crimeTypes,
  embedded = false,
}: ReportIncidentFormProps) {
  const options = crimeTypes.length > 0 ? crimeTypes : FALLBACK_CRIME_TYPES;
  const [idJenis, setIdJenis] = useState<string>(String(options[0]?.idJenis ?? 1));
  const [keterangan, setKeterangan] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdId, setCreatedId] = useState<number | null>(null);

  useEffect(() => {
    setError(null);
    setCreatedId(null);
  }, [cameraId]);

  useEffect(() => {
    if (options.length > 0 && !options.some((o) => String(o.idJenis) === idJenis)) {
      setIdJenis(String(options[0].idJenis));
    }
  }, [options, idJenis]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreatedId(null);

    if (keterangan.trim().length < 10) {
      setError('Mohon tulis kronologi kejadian minimal 10 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idJenis: Number(idJenis),
          keterangan: keterangan.trim(),
          cctvCameraId: cameraId,
          cctvCameraName: cameraName,
          cctvGroupName: groupName,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Gagal mengirim laporan.');
      }
      setCreatedId(Number(json.id));
      setKeterangan('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan.');
    } finally {
      setSubmitting(false);
    }
  }

  const formNode = (
    <form className={styles.form} onSubmit={handleSubmit}>
      <div className={styles.field}>
        <label htmlFor={`jenis-kejahatan-${cameraId}`} className={styles.label}>
          Kategori Kejadian
        </label>
        <select
          id={`jenis-kejahatan-${cameraId}`}
          className={styles.select}
          value={idJenis}
          onChange={(e) => setIdJenis(e.target.value)}
        >
          {options.map((ct) => (
            <option key={ct.idJenis} value={ct.idJenis}>
              {ct.namaJenis}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.field}>
        <label htmlFor={`keterangan-kejadian-${cameraId}`} className={styles.label}>
          Kronologi / Keterangan
        </label>
        <textarea
          id={`keterangan-kejadian-${cameraId}`}
          className={embedded ? `${styles.textarea} ${styles.textareaCompact}` : styles.textarea}
          placeholder="Jelaskan aktivitas mencurigakan, ciri kendaraan, atau insiden yang terlihat pada siaran kamera..."
          value={keterangan}
          onChange={(e) => setKeterangan(e.target.value)}
          maxLength={2000}
          required
        />
      </div>

      {error ? (
        <div className={`${styles.feedback} ${styles.feedbackErr}`} role="alert">
          {error}
        </div>
      ) : null}

      {createdId ? (
        <div className={`${styles.feedback} ${styles.feedbackOk}`} role="status">
          <span>Laporan berhasil dicatat.</span>
          <Link href={`/laporan/${createdId}`} className={styles.link}>
            Lihat detail laporan →
          </Link>
        </div>
      ) : null}

      <Button type="submit" variant="primary" disabled={submitting}>
        <Send size={14} />
        <span>{submitting ? 'Menyimpan laporan...' : 'Kirim Laporan'}</span>
      </Button>
    </form>
  );

  if (embedded) {
    return (
      <div className={styles.embeddedWrap}>
        <div className={styles.embeddedHeader}>
          <h4 className={styles.embeddedTitle}>Laporkan Kejadian Terpantau</h4>
          <p className={styles.embeddedDesc}>
            Laporan akan langsung tercatat beserta referensi lokasi kamera <strong>{cameraName}</strong>.
          </p>
        </div>
        {formNode}
      </div>
    );
  }

  return (
    <BentoCard id="cctv-report-form" tiltStrength={3}>
      <CardHeader
        title="Laporkan Kejadian Terpantau"
        description="Laporan akan tercatat langsung beserta referensi titik kamera ini."
      />
      <CardBody>{formNode}</CardBody>
    </BentoCard>
  );
}

import { useEffect, useRef, useState } from 'react';
import { db, exportBackup, getSettings, importBackup, saveSettings } from '../lib/db';
import { reclassify } from '../lib/analyse';
import { resetData } from '../lib/sync';
import { runSync } from '../lib/runner';
import { fetchArchives } from '../lib/chesscom';
import { DEFAULT_THRESHOLDS, type Thresholds } from '../lib/types';
import { Header, Seg, useSettings, useSync } from '../components/ui';

/** Applique de nouveaux seuils aux analyses déjà faites (sans relancer le moteur). */
async function applyThresholds(t: Thresholds) {
  const all = await db.analyses.toArray();
  await db.analyses.bulkPut(all.map((a) => reclassify(a, t)));
}

export function UsernameForm({ onDone, cta }: { onDone?: () => void; cta: string }) {
  const settings = useSettings();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (settings) setName(settings.username);
  }, [settings?.username]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = name.trim();
    if (!u) return;
    setBusy(true);
    setErr('');
    try {
      await fetchArchives(u);
      const s = await getSettings();
      if (s.username && s.username.toLowerCase() !== u.toLowerCase()) await resetData();
      await saveSettings({ ...s, username: u });
      onDone?.();
      void runSync();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <label htmlFor="pseudo" className="t1">Pseudo Chess.com</label>
      <input id="pseudo" className="input" value={name} onChange={(e) => setName(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} placeholder="ex. MonPseudo" />
      {err && <p className="err">{err}</p>}
      <button className="btn" type="submit" disabled={busy || !name.trim()}>{busy ? 'Vérification…' : cta}</button>
    </form>
  );
}

export function Accueil() {
  return (
    <>
      <Header title="Bienvenue" sub="Analyse de vos parties Chess.com" />
      <div className="main">
        <div className="card">
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
            Indiquez votre pseudo Chess.com. L’appli importe toutes vos parties terminées, puis les analyse avec Stockfish directement sur votre téléphone, en commençant par les plus récentes.
          </p>
          <UsernameForm cta="Importer mes parties" />
        </div>
      </div>
    </>
  );
}

export function Reglages() {
  const settings = useSettings();
  const sync = useSync();
  const [t, setT] = useState<Thresholds>(DEFAULT_THRESHOLDS);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (settings) setT(settings.thresholds);
  }, [settings?.thresholds.imprecision, settings?.thresholds.erreur, settings?.thresholds.gaffe]);
  if (!settings) return <Header title="Réglages" />;

  const valid = t.imprecision > 0 && t.imprecision < t.erreur && t.erreur < t.gaffe && t.gaffe <= 100;
  const changed = JSON.stringify(t) !== JSON.stringify(settings.thresholds);
  const saveT = async (nt: Thresholds) => {
    await saveSettings({ ...settings, thresholds: nt });
    await applyThresholds(nt);
    setMsg('Seuils enregistrés : toutes les analyses sont reclassées.');
  };
  const field = (k: keyof Thresholds, label: string) => (
    <label className="field">
      <span>{label}</span>
      <input className="input" type="number" inputMode="numeric" min={1} max={100} value={t[k]} onChange={(e) => setT({ ...t, [k]: Number(e.target.value) })} />
    </label>
  );
  const doExport = async () => {
    const blob = await exportBackup();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `analyse-echecs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  const doImport = async (f: File) => {
    try {
      const n = await importBackup(await f.text());
      setMsg(`Sauvegarde restaurée : ${n} parties.`);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <>
      <Header title="Réglages" />
      <div className="main">
        <div className="card">
          <h2>Compte</h2>
          <UsernameForm cta="Enregistrer" />
          <button className="btn2" type="button" disabled={sync.running} onClick={() => void runSync()}>
            {sync.running ? 'Import en cours…' : 'Chercher les nouvelles parties'}
          </button>
          {sync.lastSync && !sync.running && (
            <p className="small">Dernier import : {new Date(sync.lastSync).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · {sync.added ?? 0} nouvelle(s) partie(s)</p>
          )}
        </div>

        <div className="card">
          <h2>Seuils de classement des coups</h2>
          <p className="small">Baisse des chances de gain (en points) à partir de laquelle un coup est classé.</p>
          {field('imprecision', 'Imprécision à partir de')}
          {field('erreur', 'Erreur à partir de')}
          {field('gaffe', 'Gaffe à partir de')}
          {!valid && <p className="err">Les seuils doivent être croissants, entre 1 et 100.</p>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn" type="button" style={{ flex: 1 }} disabled={!valid || !changed} onClick={() => void saveT(t)}>Enregistrer</button>
            <button className="btn2" type="button" onClick={() => { setT(DEFAULT_THRESHOLDS); void saveT(DEFAULT_THRESHOLDS); }}>Valeurs par défaut</button>
          </div>
        </div>

        <div className="card">
          <h2>Temps d’analyse</h2>
          <p className="small">Temps de réflexion du moteur par position. Plus long = plus précis mais plus lent (Normal ≈ 40 s pour une partie de 40 coups).</p>
          <Seg<string>
            label="Temps d’analyse"
            options={['300', '500', '1000']}
            value={String(settings.movetimeMs)}
            onChange={(v) => void saveSettings({ ...settings, movetimeMs: Number(v) })}
            labels={{ '300': 'Rapide 0,3 s', '500': 'Normal 0,5 s', '1000': 'Précis 1 s' }}
          />
        </div>

        <div className="card">
          <h2>Sauvegarde</h2>
          <p className="small">Vos données restent sur ce téléphone. Exportez-les pour les garder ou les transférer.</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn2" type="button" style={{ flex: 1 }} onClick={() => void doExport()}>Exporter</button>
            <button className="btn2" type="button" style={{ flex: 1 }} onClick={() => fileRef.current?.click()}>Importer</button>
            <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && void doImport(e.target.files[0])} />
          </div>
        </div>
        {msg && <p className="small" role="status">{msg}</p>}
        <p className="small">Analyse : Stockfish 19 (GPL) · Pièces : cburnett (Lichess) · Appli libre sous licence GPL.</p>
      </div>
    </>
  );
}

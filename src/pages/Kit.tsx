import { useState } from 'react';
import { BookOpen, Flame, Plus, Trash2 } from 'lucide-react';
import { useStore, useUI } from '../store';
import { Banner, Bar, Button, Card, CardHead, Check2, CourseChip, CourseSelect, Donut, Empty, Field, Input, Modal, PageHead, Pill, Ring, Seg, Select, Stars, Textarea, type Tone } from '../components/ui';

/** Component showcase at #kit. Use it to review the design system in light/dark, every theme and mobile width. */
export default function Kit() {
  const courses = useStore((s) => s.courses); const { say, ask } = useUI.getState();
  const [seg, setSeg] = useState('a'); const [stars, setStars] = useState<number | null>(3); const [chk, setChk] = useState(false); const [modal, setModal] = useState(false); const [cid, setCid] = useState('');
  const tones: Tone[] = ['neutral', 'accent', 'info', 'ok', 'warn', 'danger'];
  return (
    <>
      <PageHead title="Component kit" sub="Design-system showcase. Not part of the buyer navigation (open with #kit)." />
      <div className="grid gap-4.5 desk:grid-cols-2">
        <Card><CardHead title="Buttons" />
          <div className="flex flex-wrap gap-2.5"><Button variant="primary"><Plus size={16} />Primary</Button><Button>Default</Button><Button variant="ghost">Ghost</Button><Button variant="danger"><Trash2 size={16} />Danger</Button><Button size="sm">Small</Button><Button size="sm" icon><Plus size={14} /></Button><Button size="lg" variant="primary">Large</Button><Button disabled>Disabled</Button></div></Card>
        <Card><CardHead title="Pills, chips, seg, stars" />
          <div className="flex flex-col gap-3.5"><div className="flex flex-wrap gap-2">{tones.map((t) => <Pill key={t} tone={t}>{t.toUpperCase()}</Pill>)}</div>
            <div className="flex flex-wrap gap-2">{courses.length ? courses.map((c) => <CourseChip key={c.id} id={c.id} full />) : <span className="text-sm text-muted">Run `npm run dev:demo` to see course chips.</span>}</div>
            <div className="flex flex-wrap items-center gap-4"><Seg value={seg} onChange={setSeg} items={[['a', 'Table'], ['b', 'Board'], ['c', 'List']]} /><Stars value={stars} onChange={setStars} /><Check2 on={chk} onClick={() => setChk(!chk)} /></div></div></Card>
        <Card><CardHead title="Form controls" />
          <div className="grid gap-3.5 xs:grid-cols-2"><Field label="Text"><Input placeholder="Type something" /></Field><Field label="Select"><Select><option>Option one</option><option>Option two</option></Select></Field><Field label="Course select"><CourseSelect value={cid} onChange={setCid} none="No course" /></Field><Field label="Date"><Input type="date" /></Field><Field label="Notes" className="xs:col-span-2"><Textarea placeholder="Notes…" /></Field></div></Card>
        <Card><CardHead title="Charts" />
          <div className="flex flex-wrap items-center gap-6"><Ring pct={0.72} size={96}><b className="text-lg">72%</b></Ring><Donut parts={[{ v: 12, color: '#94a3b8' }, { v: 6, color: '#3b82f6' }, { v: 3, color: '#f59e0b' }, { v: 21, color: '#22c55e' }]} size={110} stroke={16}><b>42</b></Donut>
            <div className="min-w-40 flex-1 space-y-3"><Bar pct={0.8} /><Bar pct={0.5} tone="ok" /><Bar pct={0.3} tone="warn" /><Bar pct={0.15} tone="danger" /></div></div></Card>
        <Card><CardHead title="Banners" /><div className="flex flex-col gap-2"><Banner tone="danger">1 item is overdue.</Banner><Banner tone="warn"><Flame size={18} />Start now to finish on time.</Banner><Banner tone="info">Heavy days ahead.</Banner></div></Card>
        <Card><CardHead title="Overlays & feedback" />
          <div className="flex flex-wrap gap-2.5"><Button onClick={() => setModal(true)}>Open modal</Button><Button onClick={() => say('Saved!')}>Toast</Button><Button variant="danger" onClick={() => ask('This is a confirm dialog.', () => say('Confirmed'))}>Confirm dialog</Button></div></Card>
        <Card className="desk:col-span-2"><Empty icon={<BookOpen size={28} />} title="Empty state" text="Used when a module has no data yet." action={<Button variant="primary"><Plus size={16} />Add something</Button>} /></Card>
      </div>
      {modal && <Modal title="Example modal" onClose={() => setModal(false)} footer={<><Button onClick={() => setModal(false)}>Cancel</Button><Button variant="primary" onClick={() => setModal(false)}>Save</Button></>}><Field label="Title"><Input autoFocus /></Field></Modal>}
    </>
  );
}

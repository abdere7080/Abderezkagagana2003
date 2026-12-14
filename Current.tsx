import './_group.css';
import { ArrowLeft, ArrowRight, AudioLines, CircleHelp, ShieldCheck } from 'lucide-react';

function Avatar({ name, online = false }: { name: string; online?: boolean }) {
  return <span className="avatar" style={{ backgroundColor: '#779a85' }} aria-label={name}>{name.slice(0, 1)}{online && <i className="online-dot" />}</span>;
}

export function Current() {
  return <main className="room-page" dir="rtl">
    <header className="room-header">
      <button className="icon-button" aria-label="العودة إلى الاستكشاف"><ArrowRight size={19} /></button>
      <a href="#" className="brand"><span className="brand-mark">م</span><span className="wordmark">mopoly</span></a>
      <div className="room-partner"><Avatar name="سارة" online /><div><strong>سارة</strong><span><i className="online-pip" /> في الغرفة معك</span></div></div>
      <button className="skip-button">تخطّى الرفيق <ArrowLeft size={15} /></button>
    </header>
    <div className="room-layout">
      <section className="chat-column">
        <div className="room-intro"><span className="room-round-label"><span /> جولة صوتية <span className="round-separator">/</span> ٢</span><h1>رسالة تُكتب، وصوتٌ يُهدى.</h1><p>خذ وقتك. هنا لا أحد يستعجل الحكاية.</p></div>
        <div className="chat-messages">
          <article className="message theirs"><div className="message-meta"><span>سارة كتبت</span><time>١٠:٤٢</time></div><p>ما المكان الذي تتمنى زيارته هذا العام؟</p><div className="transcript verified"><span><AudioLines size={15} /> ما سمعناه</span><strong>«ما المكان الذي تتمنى زيارته هذا العام؟»</strong><small>١٠٠٪ تطابق · نجحت القراءة</small></div><div className="verified-line"><ShieldCheck size={14} /> تم التحقق من القراءة</div></article>
          <article className="message mine"><div className="message-meta"><span>أنت كتبت</span><time>١٠:٤٣</time></div><p>أحلم بزيارة الجبال وقت الشروق.</p><div className="transcript review"><span><AudioLines size={15} /> ما سمعناه</span><strong>«أحلم بزيارة الجبال وقت الشروق»</strong><small>٩٦٪ تطابق · نجحت القراءة</small></div></article>
        </div>
      </section>
      <aside className="room-aside">
        <div className="aside-card"><span className="aside-overline">قواعد الجولة</span><div className="rule-step active"><span className="step-num">١</span><div><strong>اكتب رسالة</strong><small>قصيرة، صادقة، أو مضحكة.</small></div></div><div className="rule-connector" /><div className="rule-step active"><span className="step-num">٢</span><div><strong>اقرأها بصوتك</strong><small>نسمع ونطابق الكلمات.</small></div></div><div className="aside-note"><CircleHelp size={16} /><span>يُرسل التسجيل إلى Whisper على Groq للتحويل إلى نص.</span></div></div>
        <div className="aside-quote"><span>«</span><p>أجمل الكلمات،<br />تُقال بصوت أصحابها.</p><small>— موپولي</small></div>
      </aside>
    </div>
  </main>;
}

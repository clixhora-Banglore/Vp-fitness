export function Backdrop() {
  return (
    <div
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden bg-white"
      aria-hidden="true"
    >
      <div
        className="absolute -top-32 -left-24 w-[620px] h-[620px] rounded-full opacity-60 blur-[110px]"
        style={{ background: 'radial-gradient(circle, #ecffb6 0%, transparent 70%)' }}
      />
      <div
        className="absolute top-[26%] left-[12%] w-[680px] h-[680px] rounded-full opacity-50 blur-[130px]"
        style={{ background: 'radial-gradient(circle, #d6fb00 0%, transparent 70%)' }}
      />
      <div
        className="absolute top-[42%] right-[6%] w-[620px] h-[620px] rounded-full opacity-35 blur-[130px]"
        style={{ background: 'radial-gradient(circle, #00545f 0%, transparent 70%)' }}
      />
      <div
        className="absolute top-[48%] right-[-80px] w-[580px] h-[580px] rounded-full opacity-45 blur-[120px]"
        style={{ background: 'radial-gradient(circle, #00e5ff 0%, transparent 70%)' }}
      />
      <div
        className="absolute top-[62%] -left-20 w-[640px] h-[640px] rounded-full opacity-40 blur-[120px]"
        style={{ background: 'radial-gradient(circle, #0a6cff 0%, transparent 70%)' }}
      />
      <div
        className="absolute bottom-[-100px] right-[12%] w-[680px] h-[680px] rounded-full opacity-60 blur-[120px]"
        style={{ background: 'radial-gradient(circle, #ecffb6 0%, transparent 70%)' }}
      />
      <div
        className="absolute bottom-16 left-[28%] w-[520px] h-[520px] rounded-full opacity-45 blur-[110px]"
        style={{ background: 'radial-gradient(circle, #d6fb00 0%, transparent 70%)' }}
      />
    </div>
  );
}


import ColonyGame from "@/components/ColonyGame";

export default function Page() {
  return (
    <>
      <ColonyGame />
      <noscript>
        <p className="p-6">이 게임은 자바스크립트를 켜야 실행됩니다.</p>
      </noscript>
    </>
  );
}

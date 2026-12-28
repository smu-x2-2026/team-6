import type { Metadata } from "next";
import Landing from "@/components/landing/Landing";

export const metadata: Metadata = {
  title: "콜로니 키우기 소개",
  description: "랜덤으로 분양받은 미생물을 5일 동안 돌보는 도트 육성 게임 소개",
};

export default function Page() {
  return <Landing />;
}

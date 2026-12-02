import { kit } from "@/lib/server/commerce";

export const load = () => ({ isMock: kit.isMock, isTestnet: kit.isTestnet });

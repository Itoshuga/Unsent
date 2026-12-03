import { isLocale } from "@/i18n/locales";
import { readBody, reply } from "@/infrastructure/http/member-api";
import { commandSchema } from "@/domains/community/model/contracts";
import {
  communityFailure,
  communityMember,
  communityRpc,
} from "@/domains/community/server/repository";
export async function POST(
  request: Request,
  { params }: { params: Promise<{ locale: string }> },
) {
  try {
    const { locale } = await params;
    if (!isLocale(locale)) throw Error("invalid");
    const body = commandSchema.parse(await readBody(request, 16384)),
      { user } = await communityMember();
    return reply(await communityRpc(user.id, "write_community", body));
  } catch (error) {
    const failure = communityFailure(error);
    const response = reply({ error: failure.code }, failure.status);
    if (failure.status === 429) response.headers.set("Retry-After", "60");
    return response;
  }
}

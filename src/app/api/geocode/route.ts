import { NextResponse } from "next/server";
import { z } from "zod";

import {
  formatYandexAddress,
} from "@/features/constructor/lib/format-geocoder-address";
import { getRuntimeSetting } from "@/lib/runtime-settings";

const querySchema = z.string().trim().min(3).max(200);

export async function GET(request: Request) {
  const query = querySchema.safeParse(new URL(request.url).searchParams.get("q"));

  if (!query.success) {
    return NextResponse.json({ suggestions: [] });
  }

  try {
    const apiKey = await getRuntimeSetting("YANDEX_GEOCODER_API_KEY");
    const suggestions = apiKey
      ? await getYandexSuggestions(query.data, apiKey)
      : [];

    return NextResponse.json({ suggestions });
  } catch {
    return NextResponse.json({ suggestions: [] });
  }
}

async function getYandexSuggestions(query: string, apiKey: string) {
  const url = new URL("https://geocode-maps.yandex.ru/v1/");
  url.searchParams.set("apikey", apiKey);
  url.searchParams.set("geocode", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("results", "6");
  url.searchParams.set("lang", "ru_RU");

  const response = await fetch(url, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Yandex geocoder request failed.");
  }

  const data = (await response.json()) as {
    response?: {
      GeoObjectCollection?: {
        featureMember?: Array<{
          GeoObject?: {
            metaDataProperty?: {
              GeocoderMetaData?: {
                text?: string;
                Address?: {
                  formatted?: string;
                  Components?: Array<{ kind?: string; name?: string }>;
                };
              };
            };
            Point?: { pos?: string };
          };
        }>;
      };
    };
  };

  return (data.response?.GeoObjectCollection?.featureMember ?? [])
    .map(({ GeoObject }) => {
      const [longitude, latitude] = GeoObject?.Point?.pos
        ?.split(" ")
        .map(Number) ?? [Number.NaN, Number.NaN];
      const metadata = GeoObject?.metaDataProperty?.GeocoderMetaData;
      const rawAddress = metadata?.Address?.formatted ?? metadata?.text ?? "";
      const address = formatYandexAddress(
        metadata?.Address?.Components,
        rawAddress,
      );

      return address && Number.isFinite(latitude) && Number.isFinite(longitude)
        ? { address, latitude, longitude, provider: "yandex" }
        : null;
    })
    .filter((item) => item !== null);
}

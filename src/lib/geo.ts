export interface GeoResult {
  latitude: number;
  longitude: number;
  address: string;
  neighborhood: string;
  city: string;
}

export async function reverseGeocode(
  latitude: number,
  longitude: number
): Promise<{ address: string; neighborhood: string; city: string }> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&accept-language=pt-BR`,
      {
        headers: {
          Accept: "application/json",
        },
      }
    );
    if (!res.ok) throw new Error("Nominatim failed");
    const data = await res.json();
    const addr = data.address || {};
    const road = addr.road || addr.pedestrian || addr.footway || "";
    const house = addr.house_number ? `, ${addr.house_number}` : "";
    const neighborhood =
      addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district || "";
    const city = addr.city || addr.town || addr.village || addr.municipality || "";
    const state = addr.state_code || addr.state || "";

    const formattedStreet = road
      ? `${road}${house}${neighborhood ? ` - ${neighborhood}` : ""}`
      : data.display_name?.split(",").slice(0, 3).join(",") ||
        `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

    return {
      address: formattedStreet,
      neighborhood,
      city: city && state ? `${city} - ${state}` : city || "",
    };
  } catch {
    return {
      address: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`,
      neighborhood: "",
      city: "",
    };
  }
}

export function captureCurrentLocation(): Promise<GeoResult> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("GPS indisponível neste aparelho."));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const latitude = position.coords.latitude;
        const longitude = position.coords.longitude;
        const geo = await reverseGeocode(latitude, longitude);
        resolve({
          latitude,
          longitude,
          ...geo,
        });
      },
      (err) => {
        reject(
          new Error(
            err.code === 1
              ? "Permissão de localização negada. Ative o GPS no navegador do tablet."
              : "Não foi possível obter a localização agora. Tente novamente."
          )
        );
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 15000,
      }
    );
  });
}

export function buildGoogleMapsUrl(
  latitude: number | null | undefined,
  longitude: number | null | undefined,
  address?: string | null
): string {
  if (latitude != null && longitude != null) {
    return `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
  }
  if (address && address.trim()) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address.trim())}`;
  }
  return "https://www.google.com/maps";
}

export function compressImageFile(file: File, maxWidth = 1200, quality = 0.78): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let width = img.width;
      let height = img.height;
      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else resolve(file);
        },
        "image/jpeg",
        quality
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Não foi possível processar a imagem da fachada."));
    };
    img.src = url;
  });
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Erro ao converter foto."));
    reader.readAsDataURL(blob);
  });
}

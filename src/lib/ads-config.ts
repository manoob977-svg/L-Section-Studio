export type AdSlotId =
  | "top_banner"
  | "mid_rectangle"
  | "bottom_banner"
  | "sidebar_skyscraper";

export interface AdSlotSpec {
  id: AdSlotId;
  label: string;
  desktopSize: { width: number; height: number; name: string };
  mobileSize: { width: number; height: number; name: string };
  desktopHtml: string | null;
  mobileHtml: string | null;
}

const ADSTERRA_728X90 = `<script>
  atOptions = {
    'key' : 'a2fde2b67e9372620d903b0228b64326',
    'format' : 'iframe',
    'height' : 90,
    'width' : 728,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/a2fde2b67e9372620d903b0228b64326"></script>`;

const ADSTERRA_300X250 = `<script>
  atOptions = {
    'key' : '20c1c3492393dd9e703a969d2e171caa',
    'format' : 'iframe',
    'height' : 250,
    'width' : 300,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/20c1c3492393dd9e703a969d2e171caa"></script>`;

const ADSTERRA_320X50 = `<script>
  atOptions = {
    'key' : '3e5dafcbc90136b23f9a14af8f456e45',
    'format' : 'iframe',
    'height' : 50,
    'width' : 320,
    'params' : {}
  };
</script>
<script data-cfasync="false" src="https://bauval.org/22/3e5dafcbc90136b23f9a14af8f456e45"></script>`;

export const ADSTERRA_SLOTS: Record<AdSlotId, AdSlotSpec> = {
  top_banner: {
    id: "top_banner",
    label: "Top Header Ad Slot",
    desktopSize: { width: 728, height: 90, name: "Leaderboard 728×90" },
    mobileSize: { width: 320, height: 50, name: "Mobile Banner 320×50" },
    desktopHtml: ADSTERRA_728X90,
    mobileHtml: ADSTERRA_320X50,
  },
  mid_rectangle: {
    id: "mid_rectangle",
    label: "In-Content Ad Slot",
    desktopSize: { width: 300, height: 250, name: "Medium Rectangle 300×250" },
    mobileSize: { width: 300, height: 250, name: "Medium Rectangle 300×250" },
    desktopHtml: ADSTERRA_300X250,
    mobileHtml: ADSTERRA_300X250,
  },
  bottom_banner: {
    id: "bottom_banner",
    label: "Footer Ad Slot",
    desktopSize: { width: 728, height: 90, name: "Leaderboard 728×90" },
    mobileSize: { width: 320, height: 50, name: "Mobile Banner 320×50" },
    desktopHtml: ADSTERRA_728X90,
    mobileHtml: ADSTERRA_320X50,
  },
  sidebar_skyscraper: {
    id: "sidebar_skyscraper",
    label: "Sidebar Skyscraper Ad Slot",
    desktopSize: { width: 160, height: 600, name: "Wide Skyscraper 160×600" },
    mobileSize: { width: 160, height: 600, name: "Wide Skyscraper 160×600" },
    desktopHtml: null,
    mobileHtml: null,
  },
};

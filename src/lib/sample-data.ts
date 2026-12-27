import type { LSectionReachInput, RdControlParameters } from "@/types/l-section";

export const SAMPLE_PUNJAB_PROJECT: {
  title: string;
  channelType: string;
  controls: RdControlParameters;
  reaches: LSectionReachInput[];
} = {
  title: "Gugera Branch — Chakbandi Distributary",
  channelType: "Distributary",
  controls: {
    begin_rd: 0,
    finish_rd: 15000,
    interval: 250,
  },
  reaches: [
    {
      id: "sample-1",
      reach_no: 1,
      from_rd: 0,
      to_rd: 11400,
      q_cusecs: 450.0,
      bed_level: 650.0,
      slope_per_1000ft: 0.2,
      bed_width: 32.0,
      fsd: 5.5,
      free_board: 2.0,
      bank_width: "12 / 12",
      side_slope: "1.5:1",
      confidence_score: 1,
      sort_order: 1,
    },
    {
      id: "sample-2",
      reach_no: 2,
      from_rd: 11400,
      to_rd: 13884,
      q_cusecs: 380.0,
      bed_level: 647.2,
      slope_per_1000ft: 0.25,
      bed_width: 28.0,
      fsd: 5.0,
      free_board: 2.0,
      bank_width: "10 / 10",
      side_slope: "1.5:1",
      confidence_score: 1,
      sort_order: 2,
    },
    {
      id: "sample-3",
      reach_no: 3,
      from_rd: 13884,
      to_rd: 15000,
      q_cusecs: 310.0,
      bed_level: 646.5,
      slope_per_1000ft: 0.3,
      bed_width: 24.0,
      fsd: 4.5,
      free_board: 1.5,
      bank_width: "10 / 10",
      side_slope: "1:1",
      confidence_score: 1,
      sort_order: 3,
    },
  ],
};

export const SAMPLE_NOISY_OCR_STAGING: {
  title: string;
  channelType: string;
  controls: RdControlParameters;
  reaches: LSectionReachInput[];
} = {
  title: "Lower Bari Doab — 2L Minor (OCR Scan Review)",
  channelType: "Minor",
  controls: {
    begin_rd: 0,
    finish_rd: 18500,
    interval: 250,
  },
  reaches: [
    {
      id: "ocr-demo-1",
      reach_no: 1,
      from_rd: 0,
      to_rd: 6235,
      q_cusecs: 185.5,
      bed_level: 582.45,
      slope_per_1000ft: 0.22,
      bed_width: 18.0,
      fsd: 3.8,
      free_board: 1.5,
      bank_width: "10 / 10",
      side_slope: "1.5:1",
      confidence_score: 0.96,
      cell_confidences: { from_rd: 0.99, to_rd: 0.92, slope_per_1000ft: 0.95 },
      sort_order: 1,
    },
    {
      id: "ocr-demo-2",
      reach_no: 2,
      from_rd: 6250,
      to_rd: 12780,
      q_cusecs: 142.0,
      bed_level: 580.85,
      slope_per_1000ft: 0.28,
      bed_width: 15.0,
      fsd: 3.4,
      free_board: 1.5,
      bank_width: "8 / 8",
      side_slope: "1.5:1",
      confidence_score: 0.78,
      cell_confidences: {
        from_rd: 0.71,
        slope_per_1000ft: 0.68,
        bed_level: 0.89,
      },
      sort_order: 2,
    },
    {
      id: "ocr-demo-3",
      reach_no: 3,
      from_rd: 12780,
      to_rd: 18500,
      q_cusecs: 96.0,
      bed_level: 578.9,
      slope_per_1000ft: 0.35,
      bed_width: 12.0,
      fsd: 2.9,
      free_board: 1.25,
      bank_width: "8 / 8",
      side_slope: "1:1",
      confidence_score: 0.91,
      cell_confidences: { fsd: 0.81 },
      sort_order: 3,
    },
  ],
};

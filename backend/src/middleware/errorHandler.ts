export const errorHandler = (err: any, req: any, res: any, next: any) => {
  if (err.code === "P2003") {
    return res.status(400).json({
      error: "Constraint violation",
      message: "Data ini masih terhubung dengan data lain.",
    });
  }
  if (err.code === "P2002") {
    return res.status(400).json({
      error: "Data duplikat",
      message: "Data dengan nilai ini sudah ada.",
    });
  }
  if (err.code === "P2025") {
    return res.status(404).json({ error: "Data tidak ditemukan" });
  }

  console.error(err);
  const isProd = process.env.NODE_ENV === "production";
  res.status(500).json({ error: isProd ? "Internal server error" : err.message });
};

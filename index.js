
const express = require("express");
const cors = require("cors");
const { PrismaClient } = require("@prisma/client");

const app = express();
const prisma = new PrismaClient();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// Sunucu kontrolü
app.get("/api/durum", async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        res.json({ sunucu: "Çalışıyor", veritabani: "Bağlı" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Veritabanı bağlantısı kurulamadı." });
    }
});

// ======================================
// MALZEME CRUD
// ======================================

// READ
app.get("/api/malzemeler", async (req, res) => {
    try {
        const malzemeler = await prisma.malzeme.findMany({
            orderBy: { id: "asc" }
        });
        res.json(malzemeler);
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Malzemeler getirilemedi." });
    }
});

// CREATE
app.post("/api/malzemeler", async (req, res) => {
    try {
        const { ad, miktar, birim, kat, durum } = req.body;

        if (!ad || !birim || miktar == null || kat == null) {
            return res.status(400).json({
                hata: "ad, miktar, birim ve kat zorunludur."
            });
        }

        const yeniMalzeme = await prisma.malzeme.create({
            data: {
                ad: String(ad).trim(),
                miktar: Number(miktar),
                birim: String(birim).trim(),
                kat: Number(kat),
                durum: durum || "Bekliyor"
            }
        });

        res.status(201).json(yeniMalzeme);
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Malzeme eklenemedi." });
    }
});

// UPDATE
app.put("/api/malzemeler/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { ad, miktar, birim, kat, durum } = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ hata: "Geçersiz ID." });
        }

        const guncelMalzeme = await prisma.malzeme.update({
            where: { id },
            data: {
                ...(ad !== undefined && { ad: String(ad).trim() }),
                ...(miktar !== undefined && { miktar: Number(miktar) }),
                ...(birim !== undefined && { birim: String(birim).trim() }),
                ...(kat !== undefined && { kat: Number(kat) }),
                ...(durum !== undefined && { durum })
            }
        });

        res.json(guncelMalzeme);
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Malzeme güncellenemedi." });
    }
});

// DELETE
app.delete("/api/malzemeler/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        await prisma.malzeme.delete({
            where: { id }
        });

        res.json({ mesaj: "Malzeme silindi." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Malzeme silinemedi." });
    }
});

// ======================================
// KAT CRUD
// ======================================

// READ
app.get("/api/katlar", async (req, res) => {
    try {
        const katlar = await prisma.kat.findMany({
            include: { odalar: true },
            orderBy: { katNo: "asc" }
        });

        res.json(katlar);
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Katlar getirilemedi." });
    }
});

// CREATE
app.post("/api/katlar", async (req, res) => {
    try {
        const sonKat = await prisma.kat.aggregate({
            _max: { katNo: true }
        });

        const yeniKat = await prisma.kat.create({
            data: {
                katNo: (sonKat._max.katNo || 0) + 1
            }
        });

        res.status(201).json(yeniKat);
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Kat eklenemedi." });
    }
});

// UPDATE
app.put("/api/katlar/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const katNo = Number(req.body.katNo);

        if (!Number.isInteger(id) || id <= 0 ||
            !Number.isInteger(katNo) || katNo <= 0) {
            return res.status(400).json({ hata: "Geçersiz kat bilgisi." });
        }

        const guncelKat = await prisma.kat.update({
            where: { id },
            data: { katNo }
        });

        res.json(guncelKat);
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Kat güncellenemedi." });
    }
});

// DELETE
app.delete("/api/katlar/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        await prisma.kat.delete({
            where: { id }
        });

        res.json({ mesaj: "Kat ve bağlı odaları silindi." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Kat silinemedi." });
    }
});

// ======================================
// ODA CRUD
// ======================================

// READ - Bütün odaları ve bağlı katlarını getir
app.get("/api/odalar", async (req, res) => {
    try {
        const odalar = await prisma.oda.findMany({
            include: { kat: true },
            orderBy: { id: "asc" }
        });

        res.json(odalar);
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Odalar getirilemedi." });
    }
});

// CREATE
app.post("/api/odalar", async (req, res) => {
    try {
        const { ad, tur, katId } = req.body;
        const sayisalKatId = Number(katId);

        if (!ad || !tur || !Number.isInteger(sayisalKatId) ||
            sayisalKatId <= 0) {
            return res.status(400).json({
                hata: "Oda adı, türü ve geçerli kat ID'si zorunludur."
            });
        }

        const yeniOda = await prisma.oda.create({
            data: {
                ad: String(ad).trim(),
                tur: String(tur).trim(),
                katId: sayisalKatId
            }
        });

        res.status(201).json(yeniOda);
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Oda eklenemedi." });
    }
});

// UPDATE
app.put("/api/odalar/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { ad, tur } = req.body;

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ hata: "Geçersiz oda ID'si." });
        }

        if (!ad || !tur) {
            return res.status(400).json({
                hata: "Oda adı ve türü zorunludur."
            });
        }

        const guncelOda = await prisma.oda.update({
            where: { id },
            data: {
                ad: String(ad).trim(),
                tur: String(tur).trim()
            }
        });

        res.json(guncelOda);
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Oda güncellenemedi." });
    }
});

// DELETE
app.delete("/api/odalar/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({ hata: "Geçersiz oda ID'si." });
        }

        await prisma.oda.delete({
            where: { id }
        });

        res.json({ mesaj: "Oda silindi." });
    } catch (error) {
        console.error(error);
        res.status(500).json({ hata: "Oda silinemedi." });
    }
});

// Sunucuyu başlat
app.listen(PORT, () => {
    console.log(`YapiTakip http://localhost:${PORT} adresinde çalışıyor.`);
});

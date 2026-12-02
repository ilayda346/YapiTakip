import * as THREE from "three";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js";

// ==========================================
// 1. HTML ELEMANLARI
// ==========================================

const intro = document.getElementById("intro");
const studio = document.getElementById("studio");
const startButton = document.getElementById("startButton");
const canvasArea = document.getElementById("buildingCanvas");
const emptyMessage = document.getElementById("emptyMessage");

// ==========================================
// 2. 3D SAHNE DEĞİŞKENLERİ
// ==========================================

let scene;
let camera;
let renderer;
let controls;

let building = new THREE.Group();
let floorCount = 0;
let roomCount = 0;
let selectedRoom = null;
let selectedFloor = null;

const FLOOR_HEIGHT = 2.5;

// ==========================================
// 3. RENKLER
// ==========================================

const colors = {
    wall: 0xe6dfd1,
    sideWall: 0xc5bcae,
    floor: 0x777d79,
    window: 0x78b8cf,
    door: 0x795b43,
    gold: 0xd8b77a
};

// ==========================================
// 4. 3D SAHNEYİ OLUŞTUR
// ==========================================

function createScene() {

    if (renderer) return;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x172326);

    camera = new THREE.PerspectiveCamera(
        45,
        canvasArea.clientWidth / canvasArea.clientHeight,
        0.1,
        1000
    );

    camera.position.set(9, 8, 12);

    renderer = new THREE.WebGLRenderer({
        antialias: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvasArea.clientWidth, canvasArea.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    canvasArea.appendChild(renderer.domElement);

    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 2, 0);
    controls.minDistance = 6;
    controls.maxDistance = 25;
    controls.maxPolarAngle = Math.PI / 2;

    // Kat ve oda seçme sistemi
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();

    renderer.domElement.addEventListener("click", (event) => {

        const rect = renderer.domElement.getBoundingClientRect();

        mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(mouse, camera);

        const intersections = raycaster.intersectObjects(building.children, true);

        if (intersections.length === 0) return;

        let current = intersections[0].object;
        let roomObject = null;
        let floorObject = null;

        while (current && current !== building) {

            if (current.userData.odaId !== undefined) {
                roomObject = current;
            }

            if (current.userData.katId !== undefined) {
                floorObject = current;
            }

            current = current.parent;
        }

        if (!floorObject) return;

        selectedFloor = floorObject.userData.katId;
        selectedRoom = roomObject ? roomObject.userData.odaId : null;

        if (selectedRoom !== null) {

            showOperation(
                "READ",
                "Oda Seçimi",
                `${roomObject.userData.odaAdi} seçildi. Oda ID: ${selectedRoom}, Kat ID: ${selectedFloor}.`,
                `// Seçilen kayıt
selectedRoom = ${selectedRoom};
selectedFloor = ${selectedFloor};`
            );

            console.log("Seçilen oda ID:", selectedRoom);

        } else {

            showOperation(
                "READ",
                "Kat Seçimi",
                `${floorObject.userData.katNo}. kat seçildi. Bu kata oda ekleyebilirsin.`,
                `// Seçilen katın veritabanı ID bilgisi
selectedFloor = ${selectedFloor};`
            );
        }

        console.log("Seçilen kat ID:", selectedFloor);
    });

    // Işıklar
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xffffff, 3);
    sunLight.position.set(8, 12, 8);
    sunLight.castShadow = true;
    scene.add(sunLight);

    // Zemin
    const groundGeometry = new THREE.PlaneGeometry(30, 30);

    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0x293b3d,
        roughness: 0.9
    });

    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.08;
    ground.receiveShadow = true;
    scene.add(ground);

    // İnşaat arsası
    const baseGeometry = new THREE.BoxGeometry(7, 0.25, 6);

    const baseMaterial = new THREE.MeshStandardMaterial({
        color: 0x8d928b
    });

    const base = new THREE.Mesh(baseGeometry, baseMaterial);
    base.position.y = 0.05;
    base.receiveShadow = true;
    scene.add(base);

    building.position.y = 0.18;
    scene.add(building);

    animate();
}

// ==========================================
// 5. KÜP / DUVAR OLUŞTURMA YARDIMCISI
// ==========================================

function createBox(width, height, depth, color, x, y, z) {

    const geometry = new THREE.BoxGeometry(width, height, depth);

    const material = new THREE.MeshStandardMaterial({
        color: color,
        roughness: 0.75
    });

    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return mesh;
}

// ==========================================
// 6. BİR KAT OLUŞTUR
// ==========================================

function createFloor(floorNumber, katId) {

    const floor = new THREE.Group();

    floor.userData.katId = katId;
    floor.userData.katNo = floorNumber;

    const y = (floorNumber - 1) * FLOOR_HEIGHT;

    // Katın döşemesi
    const slab = createBox(
        5, 0.18, 4,
        colors.floor,
        0, y, 0
    );

    floor.add(slab);

    // Arka duvar
    floor.add(createBox(
        5, 2.25, 0.15,
        colors.wall,
        0, y + 1.2, -1.95
    ));

    // Sol duvar
    floor.add(createBox(
        0.15, 2.25, 4,
        colors.wall,
        -2.45, y + 1.2, 0
    ));

    // Sağ duvar
    floor.add(createBox(
        0.15, 2.25, 4,
        colors.sideWall,
        2.45, y + 1.2, 0
    ));

    // Ön cephe - sol pencere alt ve üst parçaları
    floor.add(createBox(
        1.5, 0.35, 0.15,
        colors.wall,
        -1.55, y + 2.15, 1.95
    ));

    floor.add(createBox(
        1.5, 0.35, 0.15,
        colors.wall,
        -1.55, y + 0.35, 1.95
    ));

    // Sağ pencere alt ve üst parçaları
    floor.add(createBox(
        1.5, 0.35, 0.15,
        colors.wall,
        1.55, y + 2.15, 1.95
    ));

    floor.add(createBox(
        1.5, 0.35, 0.15,
        colors.wall,
        1.55, y + 0.35, 1.95
    ));

    // Pencereler
    const windowMaterial = new THREE.MeshStandardMaterial({
        color: colors.window,
        metalness: 0.2,
        roughness: 0.2
    });

    const window1 = new THREE.Mesh(
        new THREE.BoxGeometry(1.35, 1.4, 0.06),
        windowMaterial
    );

    window1.position.set(-1.55, y + 1.25, 1.96);
    floor.add(window1);

    const window2 = window1.clone();
    window2.position.x = 1.55;
    floor.add(window2);

    // Pencere çerçeveleri
    for (const x of [-1.55, 1.55]) {

        floor.add(createBox(
            0.07, 1.5, 0.1,
            0xffffff,
            x - 0.7, y + 1.25, 2
        ));

        floor.add(createBox(
            0.07, 1.5, 0.1,
            0xffffff,
            x + 0.7, y + 1.25, 2
        ));

        floor.add(createBox(
            1.4, 0.06, 0.1,
            0xffffff,
            x, y + 1.25, 2
        ));
    }

    // Ön cephede kapı
    const door = createBox(
        0.85, 1.75, 0.1,
        colors.door,
        0, y + 0.95, 2
    );

    floor.add(door);

    // İç bölme duvarı
    floor.add(createBox(
        0.12, 2.1, 1.5,
        colors.wall,
        0, y + 1.2, -1.1
    ));

    // Balkon
    const balcony = createBox(
        1.3, 0.12, 0.8,
        0x9d9d94,
        1.55, y + 0.12, 2.35
    );

    floor.add(balcony);

    // Balkon korkuluğu
    floor.add(createBox(
        1.3, 0.65, 0.06,
        0xd9d9d2,
        1.55, y + 0.48, 2.72
    ));

    // Kat numarası
    const label = createBox(
        0.35, 0.12, 0.12,
        colors.gold,
        -2.2, y + 2.35, 1.95
    );

    floor.add(label);

    building.add(floor);

    return floor;
}

// ==========================================
// 7. KAT EKLEME
// ==========================================

async function addFloor() {

    try {

        const response = await fetch("/api/katlar", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({})
        });

        if (!response.ok) {
            throw new Error("Kat veritabanına kaydedilemedi.");
        }

        const kaydedilenKat = await response.json();

        floorCount = kaydedilenKat.katNo;

        const newFloor = createFloor(
            floorCount,
            kaydedilenKat.id
        );

        newFloor.scale.y = 0.01;

        const startTime = performance.now();
        const duration = 600;

        function animateFloor(time) {

            const progress = Math.min(
                (time - startTime) / duration,
                1
            );

            newFloor.scale.y = 0.01 + progress * 0.99;

            if (progress < 1) {
                requestAnimationFrame(animateFloor);
            }
        }

        requestAnimationFrame(animateFloor);

        controls.target.y = floorCount * FLOOR_HEIGHT / 2;

        updateStats();

        showOperation(
            "CREATE",
            "Kat Oluşturma",
            `Yeni ${floorCount}. kat PostgreSQL veritabanına kaydedildi ve 3D modele eklendi.`,
            `// API İSTEĞİ
POST /api/katlar

// PRISMA
const yeniKat = await prisma.kat.create({
    data: { katNo: ${floorCount} }
});`
        );

        emptyMessage.style.display = "none";

    } catch (error) {

        console.error("Kat ekleme hatası:", error);

        alert("Kat eklenemedi. Sunucuyu ve veritabanı bağlantısını kontrol et.");
    }
}

// ==========================================
// 8. ODAYI 3B GÖRÜNÜMDE OLUŞTUR
// ==========================================

function createRoomVisual(room) {

    const floor = building.children.find(
        item => item.userData.katId === room.katId
    );

    if (!floor) {
        console.warn("Odanın katı 3D sahnede bulunamadı:", room);
        return;
    }

    if (!floor.userData.roomVisuals) {

        floor.userData.roomVisuals = new THREE.Group();
        floor.add(floor.userData.roomVisuals);
    }

    const roomVisuals = floor.userData.roomVisuals;

    const roomIndex = roomVisuals.children.length;

    const x = roomIndex % 2 === 0 ? -1.25 : 1.25;
    const z = -0.65;

    const geometry = new THREE.BoxGeometry(1.0, 0.8, 1.0);

    const material = new THREE.MeshStandardMaterial({
        color: 0x70b7a5,
        roughness: 0.65
    });

    const roomMesh = new THREE.Mesh(geometry, material);

    const floorY = (floor.userData.katNo - 1) * FLOOR_HEIGHT;

    roomMesh.position.set(x, floorY + 0.55, z);

    roomMesh.userData.odaId = room.id;
    roomMesh.userData.odaAdi = room.ad;
    roomMesh.userData.odaTuru = room.tur;

    roomVisuals.add(roomMesh);
}

// ==========================================
// 9. KAYITLI KATLARI VE ODALARI YÜKLE
// ==========================================

async function loadFloors() {

    try {

        const response = await fetch("/api/katlar");

        if (!response.ok) {
            throw new Error("Katlar yüklenemedi.");
        }

        const katlar = await response.json();

        floorCount = 0;

        katlar.forEach(kat => {

            createFloor(kat.katNo, kat.id);

            floorCount = Math.max(
                floorCount,
                kat.katNo
            );
        });

        const odaResponse = await fetch("/api/odalar");

        if (!odaResponse.ok) {
            throw new Error("Odalar yüklenemedi.");
        }

        const odalar = await odaResponse.json();

        odalar.forEach(oda => {
            createRoomVisual(oda);
        });

        roomCount = odalar.length;

        updateStats();

        controls.target.y = floorCount * FLOOR_HEIGHT / 2;

        emptyMessage.style.display =
            floorCount === 0 ? "block" : "none";

        showOperation(
            "READ",
            "Kayıtlı Katları Yükleme",
            `${floorCount} kat PostgreSQL veritabanından yüklendi.`,
            `// API
GET /api/katlar

// PRISMA
const katlar = await prisma.kat.findMany({
    include: { odalar: true }
});`
        );

    } catch (error) {

        console.error("Kat yükleme hatası:", error);

        alert("Kayıtlı katlar yüklenemedi.");
    }
}

// ==========================================
// 10. VERİTABANI BAĞLANTISINI KONTROL ET
// ==========================================

async function checkDatabaseStatus() {

    const status = document.getElementById("dbStatus");

    try {

        const response = await fetch("/api/durum");

        if (!response.ok) {
            throw new Error("Bağlantı kurulamadı");
        }

        status.textContent = "BAĞLI";

    } catch (error) {

        status.textContent = "BAĞLANTI YOK";

        console.error("Veritabanı durumu:", error);
    }
}

// ==========================================
// 11. İSTATİSTİKLERİ GÜNCELLE
// ==========================================

function updateStats() {

    document.getElementById("floorCount").textContent = floorCount;
    document.getElementById("roomCount").textContent = roomCount;
}

// ==========================================
// 12. İŞLEM PANELİNİ GÜNCELLE
// ==========================================


let processTimers = [];

function showOperation(type, title, message, code) {

    document.getElementById("codeTitle").textContent = title;
    document.getElementById("codeType").textContent = type;
    document.getElementById("codeContent").textContent = code;
    document.getElementById("operationMessage").textContent = message;

    const steps = document.querySelectorAll(".process-item");

    // Önceki animasyonları durdur.
    processTimers.forEach(timer => clearTimeout(timer));
    processTimers = [];

    // Tüm aşamaları pasif yap.
    steps.forEach(step => step.classList.remove("active"));

    // Aşamaları sırayla aktif et.
    steps.forEach((step, index) => {
        const timer = setTimeout(() => {
            step.classList.add("active");
        }, index * 400);

        processTimers.push(timer);
    });
}

// ==========================================
// 13. ANİMASYON DÖNGÜSÜ
// ==========================================

function animate() {

    requestAnimationFrame(animate);

    controls.update();

    renderer.render(scene, camera);
}

// ==========================================
// 14. PENCERE BOYUTU DEĞİŞİNCE
// ==========================================

window.addEventListener("resize", () => {

    if (!renderer || !canvasArea.clientWidth) return;

    camera.aspect =
        canvasArea.clientWidth / canvasArea.clientHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        canvasArea.clientWidth,
        canvasArea.clientHeight
    );
});

// ==========================================
// 15. AÇILIŞ PERDESİ
// ==========================================

startButton.addEventListener("click", () => {

    intro.classList.add("opening");

    setTimeout(() => {

        intro.classList.add("closed");
        studio.classList.remove("hidden");

        createScene();
        checkDatabaseStatus();
        loadFloors();

    }, 1700);
});

// ==========================================
// 16. KAT EKLE BUTONU
// ==========================================

document.getElementById("addFloorButton")
    .addEventListener("click", addFloor);

// ==========================================
// 17. KAT SİL BUTONU
// ==========================================

document.getElementById("deleteFloorButton")
    .addEventListener("click", async () => {

        if (selectedFloor === null) {
            alert("Önce 3D modelden silmek istediğin katı seç.");
            return;
        }

        if (!confirm("Seçilen kat ve içindeki odalar silinecek. Devam edilsin mi?")) {
            return;
        }

        try {

            const id = selectedFloor;

            const response = await fetch(`/api/katlar/${id}`, {
                method: "DELETE"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.hata || "Kat silinemedi.");
            }

            building.clear();

            selectedFloor = null;
            selectedRoom = null;
            floorCount = 0;
            roomCount = 0;

            updateStats();

            await loadFloors();

            showOperation(
                "DELETE",
                "Kat Silme",
                "Seçilen kat ve ona bağlı odalar silindi.",
                `// API
DELETE /api/katlar/${id}

// PRISMA
await prisma.kat.delete({
    where: { id: ${id} }
});

// İlişkili odalar onDelete: Cascade ile silinir.`
            );

        } catch (error) {

            console.error(error);
            alert(error.message);
        }
    });

// ==========================================
// 18. ODA EKLE BUTONU
// ==========================================

document.getElementById("addRoomButton")
    .addEventListener("click", async () => {

        if (selectedFloor === null) {
            alert("Önce 3D apartmandan bir kat seçmelisin.");
            return;
        }

        const ad = prompt("Oda adı:", "Salon");

        if (!ad || !ad.trim()) return;

        const tur = prompt("Oda türü:", ad.trim());

        if (!tur || !tur.trim()) return;

        try {

            const response = await fetch("/api/odalar", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    ad: ad.trim(),
                    tur: tur.trim(),
                    katId: selectedFloor
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.hata || "Oda eklenemedi.");
            }

            createRoomVisual(data);

            roomCount++;

            updateStats();

            selectedRoom = data.id;

            showOperation(
                "CREATE",
                "Oda Oluşturma",
                `${data.ad} veritabanına kaydedildi.`,
                `// API
POST /api/odalar

// PRISMA
const yeniOda = await prisma.oda.create({
    data: {
        ad: "${data.ad}",
        tur: "${data.tur}",
        katId: ${selectedFloor}
    }
});`
            );

        } catch (error) {

            console.error(error);
            alert(error.message);
        }
    });

// ==========================================
// 19. ODA GÜNCELLE BUTONU
// ==========================================

document.getElementById("updateRoomButton")
    .addEventListener("click", async () => {

        if (selectedRoom === null) {
            alert("Önce 3D modelden güncellemek istediğin odayı seç.");
            return;
        }

        const roomMesh = findRoomMesh(selectedRoom);

        if (!roomMesh) {
            alert("Seçilen odanın 3D nesnesi bulunamadı. Sayfayı yenileyip tekrar dene.");
            return;
        }

        const ad = prompt("Yeni oda adı:", roomMesh.userData.odaAdi);

        if (!ad || !ad.trim()) return;

        const tur = prompt("Yeni oda türü:", roomMesh.userData.odaTuru);

        if (!tur || !tur.trim()) return;

        try {

            const response = await fetch(`/api/odalar/${selectedRoom}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    ad: ad.trim(),
                    tur: tur.trim()
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.hata || "Oda güncellenemedi.");
            }

            roomMesh.userData.odaAdi = data.ad;
            roomMesh.userData.odaTuru = data.tur;

            showOperation(
                "UPDATE",
                "Oda Güncelleme",
                `${data.ad} bilgileri güncellendi.`,
                `// API
PUT /api/odalar/${data.id}

// PRISMA
await prisma.oda.update({
    where: { id: ${data.id} },
    data: {
        ad: "${data.ad}",
        tur: "${data.tur}"
    }
});`
            );

        } catch (error) {

            console.error(error);
            alert(error.message);
        }
    });

// ==========================================
// 20. ODA SİL BUTONU
// ==========================================

document.getElementById("deleteRoomButton")
    .addEventListener("click", async () => {

        if (selectedRoom === null) {
            alert("Önce 3D modelden silmek istediğin odayı seç.");
            return;
        }

        if (!confirm("Seçili odayı silmek istediğine emin misin?")) {
            return;
        }

        try {

            const id = selectedRoom;

            const response = await fetch(`/api/odalar/${id}`, {
                method: "DELETE"
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.hata || "Oda silinemedi.");
            }

            const roomMesh = findRoomMesh(id);

            if (roomMesh) {
                roomMesh.removeFromParent();
            }

            selectedRoom = null;

            roomCount = Math.max(0, roomCount - 1);

            updateStats();

            showOperation(
                "DELETE",
                "Oda Silme",
                "Seçilen oda veritabanından ve 3D modelden silindi.",
                `// API
DELETE /api/odalar/${id}

// PRISMA
await prisma.oda.delete({
    where: { id: ${id} }
});`
            );

        } catch (error) {

            console.error(error);
            alert(error.message);
        }
    });

// ==========================================
// 21. SEÇİLEN ODAYI BUL
// ==========================================

function findRoomMesh(id) {

    let found = null;

    building.traverse(object => {

        if (object.userData && object.userData.odaId === id) {
            found = object;
        }
    });

    return found;
}
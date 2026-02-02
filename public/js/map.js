const mapDiv = document.getElementById("map");


if (mapDiv) {
    const coordinates = JSON.parse(mapDiv.dataset.coordinates);

    if (
        Array.isArray(coordinates) &&
        coordinates.length === 2 &&
        typeof coordinates[0] === "number" &&
        typeof coordinates[1] === "number"
    ) {
        const map = L.map("map", { scrollWheelZoom: false });

        map.setView([coordinates[1], coordinates[0]], 11);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            subdomains: ["a", "b", "c"],
            maxZoom: 19,
            attribution: "&copy; OpenStreetMap contributors",
        }).addTo(map);

        L.marker([coordinates[1], coordinates[0]])
            .addTo(map)
            .bindPopup("Listing location");

        setTimeout(() => {
            map.invalidateSize();
        }, 200);
    }
}

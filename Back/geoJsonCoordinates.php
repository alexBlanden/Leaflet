<?php
//Store JSON in variable
$countryBordersFileContent = file_get_contents("./countryBorders.geo.json");
//Convert json to associative array
$decode = json_decode($countryBordersFileContent, true);

$iso_and_coordinates = [];

$requested_country = strtoupper($_REQUEST['iso'] ?? '');

//Prepare for loop
$length = count($decode['features']);

if ($requested_country === 'CY') {
    $cyprus_polygons = [];

    for ($i = 0; $i < $length; $i++) {
        $country_data = $decode['features'][$i];
        if (!in_array($country_data['properties']['name'], ['Cyprus', 'N. Cyprus'], true)) {
            continue;
        }

        $geometry = $country_data['geometry'];
        if ($geometry['type'] === 'Polygon') {
            $cyprus_polygons[] = $geometry['coordinates'];
        } elseif ($geometry['type'] === 'MultiPolygon') {
            $cyprus_polygons = array_merge($cyprus_polygons, $geometry['coordinates']);
        }
    }

    if ($cyprus_polygons) {
        $iso_and_coordinates[] = [
            'iso_a2' => 'CY',
            'coordinates' => [
                'type' => 'MultiPolygon',
                'coordinates' => $cyprus_polygons
            ]
        ];
    }
} else {
    // Match the requested ISO code and return its border geometry.
    for ($i = 0; $i < $length; $i++) {
        if ($decode['features'][$i]['properties']['iso_a2'] == $requested_country) {
            array_push(
                $iso_and_coordinates,
                array(
                    "iso_a2" => $decode['features'][$i]['properties']['iso_a2'],
                    "coordinates" => $decode['features'][$i]['geometry']
                )
            );
        }
    }
}


$output['status']["code"] = "200";
$output['status']["name"] = "ok";
$output["data"] = $iso_and_coordinates;


header('Access-Control-Allow-Origin: *');
header('Content-Type: application/json; charset=UTF-8');



echo json_encode($output);

?>
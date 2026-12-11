<?php

namespace App\Libraries;

class StokDemoData
{
    /**
     * @return list<array<string, mixed>>
     */
    public static function rows(): array
    {
        $products = [
            ['PRM-01', 'Pertalite', 10000, 20000, 2000, 0.72],
            ['PRM-02', 'Pertamax', 12500, 15000, 1500, 0.45],
            ['PRM-03', 'Pertamax Turbo', 14400, 10000, 1000, 0.16],
            ['PRM-04', 'Dexlite', 13700, 12000, 1200, 0.58],
            ['PRM-05', 'Biosolar', 6800, 16000, 1600, 0.09],
        ];
        $drivers = ['Budi', 'Agus', 'Rudi', 'Dedi', 'Joko'];
        $rows = [];
        $id = 0;

        foreach ($products as $index => $product) {
            [$code, $name, $price, $capacity, $deadStock, $ratio] = $product;
            $sales = [];
            for ($day = 0; $day < 7; $day++) {
                $sales[] = (int) round($capacity * 0.09 * (0.8 + 0.4 * (($day * 7 + $index * 3) % 5) / 4));
            }

            $delivery = (int) round($capacity * 0.4);
            $stock = $capacity * $ratio + array_sum($sales) - $delivery;
            $meter = 50000 + $index * 9000;

            foreach ($sales as $day => $volume) {
                $date = date('Y-m-d', strtotime('-' . (6 - $day) . ' days'));
                $stock -= $volume;
                $id++;
                $row = [
                    'product_code' => $code,
                    'product_name' => $name,
                    'category' => 'BBM',
                    'product_id' => $index + 1,
                    'price_per_liter' => $price,
                    'tank_id' => $index + 1,
                    'tank_number' => 'T-0' . ($index + 1),
                    'max_capacity' => $capacity,
                    'dead_stock' => $deadStock,
                    'sale_id' => $id,
                    'tank_id_sumber' => $index + 1,
                    'shift' => $day % 3 + 1,
                    'opening_meter' => $meter,
                    'closing_meter' => $meter + $volume,
                    'volume_sold' => $volume,
                    'total_revenue' => $volume * $price,
                    'recorded_date' => $date,
                ];
                $meter += $volume;

                if ($day === 2) {
                    $stock += $delivery;
                    $row += [
                        'delivery_id' => $id,
                        'lo_number' => 'LO-' . str_replace('-', '', $date) . '-' . ($index + 1),
                        'tank_id_tujuan' => $index + 1,
                        'volume_ordered' => $delivery,
                        'volume_received' => $delivery - 20,
                        'driver_name' => $drivers[$index],
                        'truck_plate' => 'D 80' . ($index + 1) . ' PTM',
                        'received_at' => $date . ' 08:30:00',
                    ];
                }
                $row['current_stock'] = (int) round($stock);
                $rows[] = $row;
            }
        }

        $fields = [
            'product_code', 'product_name', 'category', 'product_id', 'price_per_liter',
            'tank_id', 'tank_number', 'max_capacity', 'dead_stock', 'current_stock',
            'delivery_id', 'lo_number', 'tank_id_tujuan', 'volume_ordered', 'volume_received',
            'driver_name', 'truck_plate', 'received_at', 'sale_id', 'tank_id_sumber',
            'shift', 'opening_meter', 'closing_meter', 'volume_sold', 'total_revenue', 'recorded_date',
        ];
        foreach ($rows as &$row) {
            $row = array_replace(array_fill_keys($fields, null), $row);
        }
        unset($row);

        return $rows;
    }
}

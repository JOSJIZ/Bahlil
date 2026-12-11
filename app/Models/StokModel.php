<?php

namespace App\Models;

use CodeIgniter\Model;
use RuntimeException;

class StokModel extends Model
{
    protected $table            = 'tb_stok';
    protected $primaryKey       = 'kode_bbm';
    protected $returnType       = 'array';
    protected $useAutoIncrement = true;
    protected $allowedFields    = [
        'kode_bbm',
        'product_code', 'product_name', 'category', 'product_id', 'price_per_liter',
        'tank_id', 'tank_number', 'max_capacity', 'dead_stock', 'current_stock',
        'delivery_id', 'lo_number', 'tank_id_tujuan', 'volume_ordered', 'volume_received',
        'driver_name', 'truck_plate', 'received_at', 'sale_id', 'tank_id_sumber',
        'shift', 'opening_meter', 'closing_meter', 'volume_sold', 'total_revenue', 'recorded_date',
    ];

    /**
     * @return list<array<string, mixed>>
     */
    public function getAll(): array
    {
        $rows = $this->orderBy($this->primaryKey)->findAll();

        foreach ($rows as &$row) {
            if (!empty($row['received_at'])) {
                $row['received_at'] = str_replace(' ', 'T', substr($row['received_at'], 0, 16));
            }
        }
        unset($row);

        return $rows;
    }

    /**
     * @param array<string, mixed> $input
     * @return array<string, mixed>
     */
    public function clean(array $input): array
    {
        $row = [];
        foreach ($this->allowedFields as $field) {
            if (!array_key_exists($field, $input)) {
                continue;
            }

            $value = $input[$field];
            if (is_array($value) || is_object($value)) {
                throw new \InvalidArgumentException('Nilai kolom tidak valid.');
            }
            $row[$field] = $value === '' || $value === null ? null : $value;
        }

        if (isset($row['received_at'])) {
            $row['received_at'] = str_replace('T', ' ', (string) $row['received_at']);
        }

        return $row;
    }

    /**
     * @param array<string, mixed> $row
     */
    public function insertRow(array $row): void
    {
        if (!$this->insert($row)) {
            throw new RuntimeException('Data stok gagal disimpan.');
        }
    }

    /**
     * @param array<string, mixed> $row
     */
    public function updateById(int $id, array $row): void
    {
        if (!$this->update($id, $row)) {
            throw new RuntimeException('Data stok gagal diperbarui.');
        }
    }

    /**
     * @param list<array<string, mixed>> $rows
     */
    public function insertRows(array $rows): void
    {
        $db = $this->db;
        $db->transBegin();

        try {
            foreach ($rows as $row) {
                $clean = $this->clean($row);
                if ($clean !== []) {
                    $this->insertRow($clean);
                }
            }
            if (!$db->transStatus()) {
                throw new RuntimeException('Import data gagal.');
            }
            $db->transCommit();
        } catch (\Throwable $exception) {
            $db->transRollback();
            throw $exception;
        }
    }

    /**
     * @param list<array<string, mixed>> $rows
     */
    public function replaceAll(array $rows): void
    {
        $db = $this->db;
        $db->transBegin();

        try {
            $db->table($this->table)->emptyTable();
            foreach ($rows as $row) {
                $clean = $this->clean($row);
                $id = $row[$this->primaryKey] ?? null;
                if ($id !== null && $id !== '') {
                    $clean[$this->primaryKey] = (int) $id;
                }
                if ($clean !== []) {
                    $this->insertRow($clean);
                }
            }
            if (!$db->transStatus()) {
                throw new RuntimeException('Data gagal dipulihkan.');
            }
            $db->transCommit();
        } catch (\Throwable $exception) {
            $db->transRollback();
            throw $exception;
        }
    }
}

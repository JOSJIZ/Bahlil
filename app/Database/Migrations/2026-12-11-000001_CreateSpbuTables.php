<?php

namespace App\Database\Migrations;

use CodeIgniter\Database\Migration;

class CreateSpbuTables extends Migration
{
    public function up()
    {
        $this->forge->addField([
            'kode_bbm'        => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true, 'auto_increment' => true],
            'product_code'    => ['type' => 'VARCHAR', 'constraint' => 30, 'null' => true],
            'product_name'    => ['type' => 'VARCHAR', 'constraint' => 60, 'null' => true],
            'category'        => ['type' => 'VARCHAR', 'constraint' => 30, 'null' => true],
            'product_id'      => ['type' => 'INT', 'null' => true],
            'price_per_liter' => ['type' => 'DECIMAL', 'constraint' => '12,2', 'null' => true],
            'tank_id'         => ['type' => 'INT', 'null' => true],
            'tank_number'     => ['type' => 'VARCHAR', 'constraint' => 20, 'null' => true],
            'max_capacity'    => ['type' => 'DECIMAL', 'constraint' => '14,2', 'null' => true],
            'dead_stock'      => ['type' => 'DECIMAL', 'constraint' => '14,2', 'null' => true],
            'current_stock'   => ['type' => 'DECIMAL', 'constraint' => '14,2', 'null' => true],
            'delivery_id'     => ['type' => 'INT', 'null' => true],
            'lo_number'       => ['type' => 'VARCHAR', 'constraint' => 50, 'null' => true],
            'tank_id_tujuan'  => ['type' => 'INT', 'null' => true],
            'volume_ordered'  => ['type' => 'DECIMAL', 'constraint' => '14,2', 'null' => true],
            'volume_received' => ['type' => 'DECIMAL', 'constraint' => '14,2', 'null' => true],
            'driver_name'     => ['type' => 'VARCHAR', 'constraint' => 80, 'null' => true],
            'truck_plate'     => ['type' => 'VARCHAR', 'constraint' => 20, 'null' => true],
            'received_at'     => ['type' => 'DATETIME', 'null' => true],
            'sale_id'         => ['type' => 'INT', 'null' => true],
            'tank_id_sumber'  => ['type' => 'INT', 'null' => true],
            'shift'           => ['type' => 'INT', 'null' => true],
            'opening_meter'   => ['type' => 'DECIMAL', 'constraint' => '16,2', 'null' => true],
            'closing_meter'   => ['type' => 'DECIMAL', 'constraint' => '16,2', 'null' => true],
            'volume_sold'     => ['type' => 'DECIMAL', 'constraint' => '14,2', 'null' => true],
            'total_revenue'   => ['type' => 'DECIMAL', 'constraint' => '16,2', 'null' => true],
            'recorded_date'   => ['type' => 'DATE', 'null' => true],
        ]);
        $this->forge->addKey('kode_bbm', true);
        $this->forge->addKey('recorded_date');
        $this->forge->addKey('tank_number');
        $this->forge->addKey('product_name');
        $this->forge->createTable('tb_stok', true);

        $this->forge->addField([
            'id'            => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true, 'auto_increment' => true],
            'username'      => ['type' => 'VARCHAR', 'constraint' => 50],
            'password_hash' => ['type' => 'VARCHAR', 'constraint' => 255],
            'role'          => ['type' => 'VARCHAR', 'constraint' => 20],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addUniqueKey('username');
        $this->forge->createTable('tb_user', true);

        $this->forge->addField([
            'kunci' => ['type' => 'VARCHAR', 'constraint' => 50],
            'nilai' => ['type' => 'VARCHAR', 'constraint' => 255, 'null' => true],
        ]);
        $this->forge->addKey('kunci', true);
        $this->forge->createTable('tb_pengaturan', true);
    }

    public function down()
    {
        $this->forge->dropTable('tb_pengaturan', true);
        $this->forge->dropTable('tb_user', true);
        $this->forge->dropTable('tb_stok', true);
    }
}

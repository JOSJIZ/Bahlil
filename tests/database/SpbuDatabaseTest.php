<?php

use App\Models\StokModel;
use CodeIgniter\Test\CIUnitTestCase;
use CodeIgniter\Test\DatabaseTestTrait;

/**
 * @internal
 */
final class SpbuDatabaseTest extends CIUnitTestCase
{
    use DatabaseTestTrait;

    protected $namespace = 'App';
    protected $basePath = APPPATH . 'Database';
    protected $seed = \App\Database\Seeds\SpbuSeeder::class;

    public function testMigrationAndSeederCreateInitialApplicationData(): void
    {
        $stock = new StokModel();

        $this->assertCount(35, $stock->getAll());
        $this->assertTrue($this->db->table('tb_user')->where('role', 'admin')->countAllResults() === 1);
        $this->assertSame(
            '1.2',
            $this->db->table('tb_pengaturan')->where('kunci', 'batas')->get()->getRowArray()['nilai'],
        );
    }
}

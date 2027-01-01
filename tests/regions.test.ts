import { test } from 'node:test'
import assert from 'node:assert/strict'
import { schools } from '../src/domain/catalog.ts'
import { citiesIn, provinceOf, provinceOrder } from '../src/domain/regions.ts'

test('每所收录院校的城市都能归入唯一省份，且省内城市无重复', () => {
  const cities = [...new Set(Object.values(schools).map(school => school.city))]
  for (const city of cities) assert.ok(provinceOf(city), `缺少省份映射：${city}`)
  const grouped = provinceOrder.flatMap(province => citiesIn(province))
  assert.equal(new Set(grouped).size, grouped.length)
  assert.deepEqual(new Set(grouped), new Set(cities))
})

test('地区筛选正确处理自治区、直辖市与省直辖县级市', () => {
  assert.equal(provinceOf('石河子'), '新疆维吾尔自治区')
  assert.equal(provinceOf('勐腊'), '云南省')
  assert.equal(provinceOf('杨凌'), '陕西省')
  assert.equal(provinceOf('延吉'), '吉林省')
  assert.equal(provinceOf('北京'), '北京市')
  assert.deepEqual(citiesIn('辽宁省'), ['沈阳', '大连'])
})

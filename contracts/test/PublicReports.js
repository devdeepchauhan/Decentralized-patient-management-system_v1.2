const { expect } = require('chai');
const { ethers } = require('hardhat');

describe('PublicReports', () => {
  let owner, relay, other, registry;
  const id = ethers.hexlify(ethers.randomBytes(32));
  beforeEach(async () => {
    [owner, relay, other] = await ethers.getSigners();
    registry = await ethers.deployContract('PublicReports', [relay.address]);
  });
  it('permits only the designated relayer, even the deployer cannot publish', async () => {
    for (const actor of [owner, other]) {
      await expect(registry.connect(actor).publish(id, 0, 1, 2)).to.be.revertedWith('Only relayer');
    }
    await expect(ethers.deployContract('PublicReports', [ethers.ZeroAddress])).to.be.revertedWith('Missing relayer');
  });
  it('rejects invalid categories, empty IDs and overwrites', async () => {
    const writer = registry.connect(relay);
    await expect(writer.publish(ethers.ZeroHash, 0, 0, 0)).to.be.revertedWith('Invalid or duplicate ID');
    for (const args of [[5, 0, 0], [0, 5, 0], [0, 0, 5]]) {
      await expect(writer.publish(id, ...args)).to.be.revertedWith('Unknown category');
    }
    await writer.publish(id, 1, 2, 3);
    await expect(writer.publish(id, 0, 0, 0)).to.be.revertedWith('Invalid or duplicate ID');
    expect(await registry.read(id)).to.deep.equal([id, 1n, 2n, 3n]);
  });
  it('has bounded newest-first pages and transparent category labels', async () => {
    const second = ethers.hexlify(ethers.randomBytes(32));
    await registry.connect(relay).publish(id, 0, 1, 2);
    await registry.connect(relay).publish(second, 3, 0, 1);
    expect((await registry.latest(0, 1))[1][0].id).to.equal(second);
    expect((await registry.latest(1, 2))[1][0].id).to.equal(id);
    expect((await registry.latest(2, 2))[1]).to.have.length(0);
    expect((await registry.catalog())[0][3]).to.equal('Skin irritation');
    await expect(registry.latest(0, 21)).to.be.revertedWith('Invalid page size');
  });
  it('exposes only random IDs and three codes in calls, events and report storage', async () => {
    const tx = await registry.connect(relay).publish(id, 3, 0, 1);
    expect(tx.data.length).to.equal(10 + 64 * 4);
    const receipt = await tx.wait();
    expect(receipt.logs).to.have.length(1);
    expect(receipt.logs[0].topics.slice(1)).to.deep.equal([id]);
    expect(receipt.logs[0].data).to.equal('0x');
    expect(await registry.read(id)).to.deep.equal([id, 3n, 0n, 1n]);
  });
});

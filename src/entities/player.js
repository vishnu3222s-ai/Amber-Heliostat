export class Player {
  constructor(context, bounds, physics = {}, colliders = []) {
    this.context = context;
    this.bounds = bounds;
    this.colliders = colliders;
    this.width = 38;
    this.height = 58;
    this.x = bounds.x + bounds.width / 2 - this.width / 2;
    this.y = 414 - this.height;
    this.speed = 220;
    this.facing = 1;
    this.velocityX = 0;
    this.velocityY = 0;
    this.gravity = physics.gravity ?? 900;
    this.jumpSpeed = physics.jumpSpeed ?? 430;
    this.groundY = 430 - this.height;
    this.isGrounded = true;
  }

  update(keys, deltaTime) {
    let direction = 0;

    if (keys.ArrowLeft || keys.KeyA) direction -= 1;
    if (keys.ArrowRight || keys.KeyD) direction += 1;

    const targetVelocityX = direction * this.speed;
    const response = direction === 0 ? 1800 : 1200;
    const difference = targetVelocityX - this.velocityX;
    this.velocityX += Math.sign(difference) * Math.min(Math.abs(difference), response * deltaTime);

    if (direction !== 0) this.facing = direction;

    const previousX = this.x;
    this.x += this.velocityX * deltaTime;
    this.resolveHorizontalCollisions(previousX);

    this.velocityY += this.gravity * deltaTime;
    const previousY = this.y;
    this.y += this.velocityY * deltaTime;
    this.resolveVerticalCollisions(previousY);

    const minX = this.bounds.x + 8;
    const maxX = this.bounds.x + this.bounds.width - this.width - 8;
    const minY = this.bounds.y + 100;

    this.x = Math.max(minX, Math.min(maxX, this.x));
    this.y = Math.max(minY, this.y);
  }

  overlaps(other) {
    return this.x < other.x + other.width
      && this.x + this.width > other.x
      && this.y < other.y + other.height
      && this.y + this.height > other.y;
  }

  resolveHorizontalCollisions(previousX) {
    for (const collider of this.colliders) {
      if (!this.overlaps(collider)) continue;

      if (this.velocityX > 0 && previousX + this.width <= collider.x) {
        this.x = collider.x - this.width;
      } else if (this.velocityX < 0 && previousX >= collider.x + collider.width) {
        this.x = collider.x + collider.width;
      }
      this.velocityX = 0;
    }
  }

  resolveVerticalCollisions(previousY) {
    this.isGrounded = false;

    for (const collider of this.colliders) {
      if (!this.overlaps(collider)) continue;

      const previousBottom = previousY + this.height;
      const previousTop = previousY;

      if (this.velocityY >= 0 && previousBottom <= collider.y) {
        this.y = collider.y - this.height;
        this.velocityY = 0;
        this.isGrounded = true;
      } else if (this.velocityY < 0 && previousTop >= collider.y + collider.height) {
        this.y = collider.y + collider.height;
        this.velocityY = 0;
      }
    }
  }

  jump() {
    if (this.isGrounded) {
      this.velocityY = -this.jumpSpeed;
      this.isGrounded = false;
    }
  }

  draw() {
    const context = this.context;
    const x = this.x;
    const y = this.y;

    context.save();
    context.translate(x + this.width / 2, y + this.height / 2);
    context.scale(this.facing, 1);
    context.translate(-this.width / 2, -this.height / 2);

    context.fillStyle = "rgba(0, 0, 0, 0.32)";
    context.beginPath();
    context.ellipse(this.width / 2, this.height - 2, 20, 7, 0, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#31251c";
    context.fillRect(8, 40, 8, 16);
    context.fillRect(23, 40, 8, 16);

    context.fillStyle = "#6b3f1d";
    context.fillRect(5, 21, 28, 24);

    context.fillStyle = "#a86f32";
    context.beginPath();
    context.moveTo(4, 27);
    context.lineTo(34, 27);
    context.lineTo(38, 45);
    context.lineTo(1, 45);
    context.closePath();
    context.fill();

    context.fillStyle = "#d7a45b";
    context.beginPath();
    context.arc(19, 16, 11, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#3a2418";
    context.beginPath();
    context.moveTo(8, 15);
    context.quadraticCurveTo(18, 1, 31, 13);
    context.lineTo(34, 21);
    context.lineTo(5, 21);
    context.closePath();
    context.fill();

    context.fillStyle = "#20160f";
    context.beginPath();
    context.arc(24, 16, 1.5, 0, Math.PI * 2);
    context.fill();

    context.fillStyle = "#8b4b18";
    context.fillRect(31, 26, 6, 15);
    context.fillStyle = "#fde68a";
    context.beginPath();
    context.arc(34, 25, 4, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}
